// Slug Crossing's intro: the morning after the storm, a bus on its way, and a slug with the right of way.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Slug Crossing', sub: 'Fernhollow Grove · an April morning in 1983' },
  waiting: { from: { at: [-32.6, 4, 26.6], look: [-41, 3.95, 19.9] }, to: { at: [-33.6, 4, 27.4], look: [-40.6, 4, 19.9] } },
  music: { bpm: 104, voice: 'pluck', chords: 'G G C G Em C D G', tune: 'b4 d5 g5 . d5 b4 . . g4 . b4 . d5 - . . e5 . g5 e5 c5 . e5 . d5 - b4 . g4 - . . e5 . g5 . b5 . g5 . e5 . c5 . g5 - e5 . f#5 . a5 . d5 . f#5 . g5 - - - . . . .' },
  shots: [
    { seconds: 6.3, from: { at: [-29, 6.5, 30], look: [-39, 7.5, 15], fov: 68 }, to: { at: [-31.6, 4.8, 28], look: [-39.5, 4.6, 18], fov: 64 },
      say: 'The storm is over, and the redwoods are still here. The trail isn\'t.' },
    { seconds: 4.6, from: { at: [-18.4, 5.2, 12.2], look: [-22, 3.8, 9], fov: 60 }, to: { at: [-19.2, 4.9, 11.6], look: [-22, 3.8, 9], fov: 54 },
      say: 'The wind spun the signposts and floated the boardwalk away.' },
    { seconds: 4.8, from: { at: [-34.4, 4.6, 24.0], look: [-38.4, 2.9, 20.8], fov: 56 }, to: { at: [-35.2, 4.2, 23.2], look: [-38.4, 2.9, 20.8], fov: 48 },
      say: '“Trail opens at noon! I\'m on my way with forty second graders.”', who: 'Juniper, on the radio' },
    { seconds: 4.8, from: { at: [29.6, 6.6, -24.4], look: [32.7, 4.9, -27.6], fov: 58 }, to: { at: [30.4, 6.0, -25.2], look: [32.7, 4.9, -27.6], fov: 48 },
      say: 'And this is Gerald. Gerald has the right of way. Nobody moves Gerald.' },
    { seconds: 4.7, from: { at: [9.6, 16.4, 0.5], look: [24, 13.2, -12], fov: 66 }, to: { at: [11.4, 16.0, -1.6], look: [25, 13.2, -14], fov: 62 },
      say: 'Clear the way to the canopy walk, high up in the trees.' },
    { seconds: 4.8, from: { at: [-36.4, 5.4, 27.6], look: [-39, 3.6, 18], fov: 68 }, to: 'you',
      say: 'Everything you need is on a sign, or in the field book (B).' },
  ],
  first: () => 'Start at the map board: match the four trails to their side views',
  story: [
    'Last night\'s storm made a mess of Fernhollow Grove, and you\'re the storm crew. Juniper, who looks after the trails, is driving a bus with forty second graders and will be here at noon.',
    'Your goal: put the trail right, from the signposts to the boardwalk, get past Gerald (politely) and open the canopy walk before the bus comes.',
    'It\'s a real forest: climb the hills and look around. The field book (B) explains the plants and the maps. After the signposts there\'s plenty you can do in any order, so split up if you like.',
  ],
});
