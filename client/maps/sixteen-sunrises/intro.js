// Sixteen Sunrises's intro: your first morning in orbit, on a station that has gone back to bed.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Sixteen Sunrises', sub: 'Station Heron, 260 miles up · spring 2049' },
  exposure: 1.4,
  waiting: { from: { at: [4.6, 9.6, 4.9], look: [-3.4, 6.6, -5.6] }, to: { at: [4.9, 11, 3.6], look: [-3.4, 6.8, -5.2] } },
  music: { bpm: 76, voice: 'strings', chords: 'C Gsus Am Fmaj7 C Em F G', tune: 'g4 - - - c5 - e5 - d5 - - - g5 - - - e5 - - - c5 - b4 - a4 - - - - - . . g4 - - - c5 - e5 - g5 - - - b5 - - - a5 - - - f5 - c5 - d5 - - - - - . .' },
  shots: [
    { seconds: 6.6, from: { at: [46, 22, 30], look: [10, 17, 0], fov: 50 }, to: { at: [41, 20, 26], look: [10.5, 15.5, 0], fov: 50 },
      say: 'Day one for Crew 19, on a station that sees sixteen sunrises a day.' },
    { seconds: 5.4, from: { at: [4.8, 15.5, 4.6], look: [-1.5, 0, -1.5], fov: 72 }, to: { at: [4.4, 11.5, 4.2], look: [-1.5, 0, -1.5], fov: 72 },
      say: 'But something bumped the big SLEEP button, and the station dozed off.' },
    { seconds: 5, from: { at: [1.6, 9.6, 9.0], look: [-3, 9.4, 14.6], fov: 68 }, to: { at: [0.8, 9.4, 9.6], look: [-3.4, 9.4, 14.6], fov: 64 },
      say: 'It has tumbled, too. It thinks last month\'s crew is still in bed.' },
    { seconds: 5.8, from: { at: [2.6, 4.2, 3.2], look: [0, -4, 0], fov: 70 }, to: { at: [1.6, 2.6, 2.2], look: [0, -4, 0], fov: 66 },
      say: 'In ninety minutes Odile arrives. She designed all this, and she\'s never been up here.' },
    { seconds: 5.6, from: { at: [5.0, 10.4, 5.2], look: [-3.8, 8.0, -5.6], fov: 68 }, to: { at: [4.2, 9.6, 4.2], look: [-4, 7.4, -5.8], fov: 64 },
      say: 'Wake the station up, put its systems right, and catch her capsule as it passes.' },
    { seconds: 6.2, from: { at: [3.4, 10.6, 13.6], look: [-1.5, 8.8, 7], fov: 72 }, to: 'you',
      say: 'You float where you look. Space takes you up, C takes you down. First, get this door open.' },
  ],
  first: () => 'Start at the panel by the door. There\'s a number on your back: ask somebody to read it',
  story: [
    'It\'s your first morning on Station Heron, and it has gone to sleep and rolled over. In ninety minutes Odile Marchetti, who designed it thirty years ago and has never been up, flies past in a small round capsule.',
    'Your goal: wake the station, put its six systems right, balance it, catch the capsule with the arm, and open the hatch for her.',
    'You\'re weightless: you float where you look, Space goes up and C goes down. There\'s never enough power for every room, so talk about which ones should be awake.',
  ],
});
