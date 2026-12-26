// Cleanup on Aisle Nine's intro: opening day, a sleepy night crew, and a store that won't open.
import { storyboard } from '../../intro-clip.js';

// Everybody dozed off in a different corner, so the last shot starts over your own shoulder
const overYourShoulder = (you) => {
  const [x, , z] = you?.position ?? [-26.5, 1.6, 8.6], yaw = you?.rotationY ?? -Math.PI / 2, dx = -Math.sin(yaw), dz = -Math.cos(yaw);
  return { at: [x + dx * 0.3, 2.5, z + dz * 0.3], look: [x + dx * 3, 0.9, z + dz * 3], fov: 74 };
};

export const INTRO = storyboard({
  title: { text: 'Cleanup on Aisle Nine', sub: 'Tuttle\'s Megamart · July 6, 2004, 6:30 a.m.' },
  waiting: { from: { at: [11.6, 2.9, 9.4], look: [-5, 0.9, -6] }, to: { at: [9.6, 2.9, 10.2], look: [-6, 0.9, -5] } },
  music: { bpm: 118, voice: 'vibes', chords: 'Dmaj7 Bm7 Em7 A7 Dmaj7 Bm7 Gmaj7 A7', tune: 'f#5 . a5 . c#6 . a5 . b5 - a5 . f#5 - d5 . e5 . g5 . b5 . g5 . a5 - - . e5 - . . f#5 . a5 . d6 . c#6 . b5 - f#5 . d5 - . . g5 . b5 . d6 . b5 . a5 - c#6 - a5 - . .', drums: 'k.h.s.h.' },
  shots: [
    { seconds: 6.6, from: { at: [14, 4.2, 11.5], look: [-6, 0.8, -5], fov: 70 }, to: { at: [6, 3.4, 10.6], look: [-9, 0.8, -4], fov: 66 },
      say: 'Opening day at the biggest grocery store in town. The doors open at eight.' },
    { seconds: 5.2, from: { at: [-20.5, 2.3, 6.4], look: [-26, 0.5, 8.8], fov: 60 }, to: { at: [-21.6, 2.0, 6.8], look: [-26, 0.6, 8.8], fov: 54 },
      say: 'You stocked shelves all night, and everybody dozed off right where they stood.' },
    { seconds: 6, from: { at: [21.6, 2.0, -25.6], look: [20.2, 1.4, -29], fov: 62 }, to: { at: [21.0, 1.7, -26.6], look: [20.2, 1.35, -29], fov: 54 },
      say: '“GOOD MORNING. THE POWER BLINKED. I REARRANGED A FEW THINGS.”', who: 'MARGE, the store computer' },
    { seconds: 5.4, from: { at: [-1.4, 2.4, 10.6], look: [0, 2.6, 2], fov: 62 }, to: { at: [2.6, 2.4, 10.4], look: [3, 2.6, 2], fov: 60 },
      say: 'Wrong signs, smudged barcodes, warm freezers. And she won\'t unlock the doors.' },
    { seconds: 5.6, from: { at: [7.6, 1.9, 15.6], look: [11, 1.6, 20.4], fov: 62 }, to: { at: [8.6, 1.8, 16.4], look: [11, 1.6, 20.4], fov: 56 },
      say: 'There\'s a line outside already. Get all nine departments ready before eight.' },
    { seconds: 6.2, from: overYourShoulder, to: 'you',
      say: 'You\'ve each woken up somewhere else in the store. Find each other, and split up the work.' },
  ],
  first: () => 'Start with the signs over the aisles: walk up and down, and see what\'s really there',
  story: [
    'Tuttle\'s Megamart opens at eight, and you\'re the night crew that just woke up. The store\'s computer, Marge, came back from a power cut with the wrong plan in her head, and she keeps the doors locked until the store is ready.',
    'Your goal: get all nine departments green on the STORE READY board, then sell the very first thing to the very first customer.',
    'You wake up in different corners of one big store. Gus\'s binder (B) explains every rule. There\'s work for everybody at once, so call out what you find.',
  ],
});
