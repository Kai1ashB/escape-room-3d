// Drawn In's intro: Wren's unfinished house, and how you came to be standing in it.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Drawn In', sub: 'Gull Point, five in the morning' },
  waiting: { from: { at: [-4.4, 2.3, 4.6], look: [1.2, 2.0, 1.0] }, to: { at: [-3.4, 2.2, 4.6], look: [1.8, 2.0, 0.8] } },
  music: { bpm: 84, voice: 'piano', chords: 'D Bm G A', tune: 'f#4 . a4 . d5 - c#5 . b4 . d5 . f#5 - e5 . d5 . b4 . g4 - a4 . c#5 - e5 - a4 - . .' },
  shots: [
    { seconds: 6.3, from: { at: [-4.5, 3.6, 4.6], look: [1.4, 1.6, 1.2], fov: 72 }, to: { at: [-2.6, 2.6, 4.5], look: [1.8, 1.8, 0.8], fov: 68 },
      say: 'The architect Wren Halloway spent forty years on one house, and never finished drawing it.' },
    { seconds: 4.8, from: { at: [-2.5, 2.5, -1.6], look: [-2.5, 0.9, -3.7], fov: 58 }, to: { at: [-2.4, 2.05, -2.3], look: [-2.4, 0.9, -3.7], fov: 52 },
      say: 'You stayed up to finish it for her. Somebody knocked over the ink...' },
    { seconds: 4.4, from: { at: [4.5, 1.9, -0.6], look: [2.3, 1.0, -4.4], fov: 66 }, to: { at: [3.6, 1.8, -0.7], look: [2.0, 1.2, -4.8], fov: 64 },
      say: '...and now you\'re inside the drawing, at full size.' },
    { seconds: 4.9, from: { at: [-3.4, 1.9, 3.2], look: [1.5, 1.4, 1.6], fov: 60 }, to: { at: [-2.2, 1.8, 3.3], look: [1.6, 1.5, 1.6], fov: 60 },
      say: 'Solid lines are real. Dashed lines aren\'t finished, so they won\'t hold you.' },
    { seconds: 4.6, from: { at: [1.4, 1.9, 1.2], look: [-1, 1.2, 5.0], fov: 62 }, to: { at: [-0.2, 1.7, 1.9], look: [-1, 1.2, 5.0], fov: 60 },
      say: 'Measure, draw and ink it until its front door opens, by six o\'clock.' },
    { seconds: 5, from: (you) => (you?.side === 'workshop' ? { at: [4.4, 2.1, -0.6], look: [1.4, 1.0, -4], fov: 68 } : { at: [-0.8, 2.1, -0.6], look: [-3.6, 0.9, -3.6], fov: 68 }), to: 'you',
      say: (you) => (you?.side === 'workshop'
        ? 'You\'re in the Workshop, the others in the Studio. One drawer passes things between you.'
        : 'You\'re in the Studio, the others in the Workshop. One drawer passes things between you.') },
  ],
  first: () => 'Start with Wren\'s note on the wall, and see which tool is lying about',
  story: [
    'Wren Halloway drew the Lantern House for forty years and never finished it. You were finishing it for her when the ink tipped over, and now you\'re inside the drawing.',
    'Your goal: measure, draw and ink the house until its front door is real and you can walk out of it, before the archive van comes at six.',
    'Some of you start in the Studio and some in the Workshop. Each room has half of every answer, and a drawer in the wall passes things through.',
  ],
});
