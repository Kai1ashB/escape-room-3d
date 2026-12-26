// Next Stop, Sunrise's intro: a green and gold train in the snow, an old game, and a sun that can wait.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Next Stop, Sunrise', sub: 'aboard the Golden Heron · the last night of 1936' },
  waiting: { from: { at: [0.9, 1.75, 27.2], look: [-0.6, 1.5, 18] }, to: { at: [-0.9, 1.75, 26.6], look: [0.4, 1.5, 18] } },
  music: { bpm: 104, voice: 'piano', chords: 'F Dm Gm C7 F Dm Gm C7', tune: 'c5 . a4 c5 f5 - e5 . d5 . a4 d5 f5 - . . a#4 . g4 a#4 d5 - . . e5 . c5 g4 e4 - . .' },
  exposure: 1.15,
  shots: [
    { seconds: 6.4, from: { at: [-15, 4.4, 33], look: [-1, 2, 12], fov: 58 }, to: { at: [-13, 3.4, 20], look: [-1, 2, 0], fov: 54 }, say: 'Once a year, the Golden Heron runs all night through the snow.' },
    { seconds: 4.6, from: { at: [0.5, 1.7, 26.4], look: [0, 1.5, 18], fov: 62 }, to: { at: [-0.2, 1.65, 23.6], look: [0, 1.5, 18], fov: 58 }, say: 'Five cars. A puzzle in each one, and a locked door.' },
    { seconds: 4.8, from: { at: [0.1, 1.55, 13.9], look: [1.6, 0.92, 11.6], fov: 50 }, to: { at: [0.5, 1.5, 13.4], look: [1.6, 0.92, 11.6], fov: 46 }, say: '“I built this train. I also hid the way to the front.”', who: 'Miss Finch' },
    { seconds: 4.6, from: { at: [0.9, 1.7, -15.4], look: [0, 1.6, -21], fov: 60 }, to: { at: [0.3, 1.75, -16.6], look: [0, 1.8, -20.4], fov: 52 }, say: 'Whoever gets to the engine may pull the whistle…' },
    { seconds: 4.8, from: { at: [-0.8, 1.9, 27.4], look: [0, 1.5, 18], fov: 66 }, to: 'you', say: '…and wake up the sun. Find your way to the front!' },
  ],
  first: () => 'Start with the view: read the brass plate by the left window, next to the locked door',
  story: [
    'Adelaide Finch builds trains, and she likes games better than speeches. So on the last night of every year her guests on the Golden Heron play the Sunrise Game: every car has one puzzle and one locked door, all the way to the engine.',
    'Your goal: get to the front of the train and pull the whistle. The sun comes up when you do, and not before. She\'s asked it.',
    'If you\'ve played one or two easy rooms, this is a nice next step. The little floating lights show what you can do next, and H asks Mr. Quill, the steward, for a hint.',
  ],
});
