// Small Hours's intro: who made you, why the chest matters and what has to happen by morning.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Small Hours', sub: 'Number 9, Quill Lane, three in the morning' },
  waiting: { from: { at: [1.5, 9.5, 7.5], look: [-8, 4.5, -8] }, to: { at: [4.5, 9.2, 6], look: [-7, 4.5, -8] } },
  music: { bpm: 88, beats: 3, voice: 'bell', chords: 'F Dm Bb C F Dm Gm C', tune: 'c5 - f5 . a5 - g5 - f5 . d5 - f5 - d5 . bb4 - c5 - - - . . c5 - f5 . a5 - c6 - a5 . f5 - g5 - bb5 . a5 - g5 - - - . .' },
  shots: [
    { seconds: 6.3, from: { at: [6, 12, 11], look: [-7, 4, -7], fov: 66 }, to: { at: [-1, 9.6, 5], look: [-9, 5, -9], fov: 62 },
      say: 'Tomorrow, ten-year-old Juno moves to the city. Only one box of toys can come.' },
    { seconds: 4.6, from: { at: [8.6, 4.4, 7.6], look: [13.4, 1.6, 3], fov: 60 }, to: { at: [9.6, 3.8, 6.2], look: [13.4, 1.6, 3], fov: 54 },
      say: 'It\'s her gran\'s sea chest. Gran made toys with secrets in them.' },
    { seconds: 4.4, from: { at: [7.2, 5.4, 1.0], look: [13.4, 2.6, 3], fov: 54 }, to: { at: [7.8, 5.0, 1.4], look: [13.4, 2.4, 3], fov: 48 },
      say: 'The chest\'s lid has dropped shut, and it opens only one way.' },
    { seconds: 5, from: { at: [-6.5, 5.6, 5.5], look: [-14.5, 2.8, 0], fov: 64 }, to: { at: [-6.5, 4.6, 2.5], look: [-14, 2.2, -2.4], fov: 62 },
      say: 'All of Gran\'s toys have to go off in one long chain reaction.' },
    { seconds: 4.6, from: { at: [-9.6, 9.0, -6.2], look: [-14, 6.8, -10.6], fov: 60 }, to: { at: [-10.6, 8.5, -7.4], look: [-14.4, 6.8, -10.6], fov: 54 },
      say: 'You\'re the clay figures Juno made tonight. You\'re awake until dawn.' },
    { seconds: 4.9, from: { at: [-9.4, 9.2, -10.6], look: [-14.4, 6.6, -8.6], fov: 68 }, to: 'you',
      say: 'Fix the toys, set them off, and get into that chest before morning.' },
  ],
  first: () => 'Start with the open tin on the desk: Gran\'s plan is in it',
  story: [
    'Juno is moving tomorrow and may take one box of toys: her gran\'s sea chest. Its lid has dropped shut. You\'re the little clay figures she made tonight, and you\'re awake until dawn.',
    'Your goal: mend Gran\'s toys (the marble run, the train, Gull Cottage) so that one pull of the lamp\'s cord sets them all off and opens the chest. Then get in.',
    'You start on the desk. There\'s an elevator down to the floor. Old Pip, the clay sailor, knows every toy: ask him for hints.',
  ],
});
