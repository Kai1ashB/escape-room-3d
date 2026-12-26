// Songlight's intro: Mira's yearly visit, Gus the grouper, and the one job you two have tonight.
import { storyboard } from '../../intro-clip.js';

// When the reef is dark: just after Gus put the lights out, and at the end, when you're about to start (client.js)
export const reefAwake = (at) => at < 11.4 || (at > 16 && at < 24.6);
export const INTRO = storyboard({
  title: { text: 'Songlight', sub: 'Tethys Station, on the sea floor · December 1997' },
  exposure: 2.2,
  waiting: { from: { at: [7.5, 2.2, 13.5], look: [0, 2.6, 2] }, to: { at: [4.5, 2.4, 15], look: [0, 2.8, 2] } },
  music: { bpm: 66, voice: 'flute', chords: 'Em Cmaj7 G D Em Cmaj7 Am7 Bm7', tune: 'b4 - - - e5 - - - d5 - - - b4 - - - g4 - - - b4 - d5 - a4 - - - - - . . b4 - - - e5 - g5 - e5 - - - c5 - - - e5 - - - d5 - c5 - b4 - - - - - . .' },
  shots: [
    { seconds: 6.3, from: { at: [8.4, 3.7, 17.2], look: [0, 3.0, 3], fov: 66 }, to: { at: [6.5, 3.0, 14.5], look: [0, 3.0, 2], fov: 62 },
      say: 'Every December, a humpback whale called Mira sings her way past this station.' },
    { seconds: 5.3, from: { at: [3.4, 4.9, 1.9], look: [5.8, 4.3, 2.6], fov: 62 }, to: { at: [3.9, 4.8, 2.0], look: [5.8, 4.3, 2.4], fov: 56 },
      say: 'You two are the night crew, and you have one job: record her song.' },
    { seconds: 4.4, from: { at: [-7.4, 2.8, 3.2], look: [-9.9, 2.0, 0.8], fov: 60 }, to: { at: [-7.8, 2.6, 2.6], look: [-9.9, 2.0, 0.8], fov: 56 },
      say: 'Then Gus, a very curious grouper, knocked out the power.' },
    { seconds: 4.4, from: { at: [3.2, 1.6, 8.0], look: [0, 1.6, 10], fov: 62 }, to: { at: [2.8, 1.4, 8.8], look: [0, 1.6, 10], fov: 58 },
      say: 'No white lights outside tonight. The reef makes its own.' },
    { seconds: 4.6, from: { at: [11.4, 2.4, 16.8], look: [13.5, 1.6, 14], fov: 58 }, to: { at: [11.8, 2.1, 16.2], look: [13.5, 1.6, 14], fov: 52 },
      say: 'Wake its glowing creatures, and they\'ll help you find your way.' },
    { seconds: 5, from: { at: [-2.3, 5.1, 3.7], look: [-6, 4.0, 0.4], fov: 70 }, to: 'you',
      say: 'Mira passes at ten to midnight. One of you inside, one out on the reef.' },
  ],
  first: () => 'Start in the lab, through the door: something in there would glow, if it were awake',
  story: [
    'Mira the humpback sings her way past Tethys Station every December, and tonight you two record her. But Gus the grouper has knocked out the power, and it\'s Dark Night: no white lights outside.',
    'Your goal: get the power back, find the hydrophone out on the reef, plug it in, and record Mira\'s song as she passes at ten to midnight.',
    'Swim out through the moon pool and back up the ladder. Some things need one of you inside and one outside. The creatures of the reef are your lamps.',
  ],
});
