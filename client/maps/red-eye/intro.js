// Red-Eye's intro: lightning, two sleeping pilots and a call for volunteers.
import { storyboard } from '../../intro-clip.js';

export const INTRO = storyboard({
  title: { text: 'Red-Eye', sub: 'Aurora Air 88, over the North Atlantic · 2:14 a.m.' },
  exposure: 1.5,
  waiting: { from: { at: [1.45, 1.7, 17], look: [-0.3, 1.05, -6] }, to: { at: [1.45, 1.7, 13], look: [-0.3, 1.05, -8] } },
  music: { bpm: 100, voice: 'synth', chords: 'Em Em C C Am Am B7 B7', tune: 'e4 . g4 . b4 . g4 . e4 . g4 . b4 - . . e4 . g4 . c5 . g4 . e4 . g4 . c5 - . . e4 . a4 . c5 . a4 . e4 . a4 . e5 - . . f#4 . a4 . b4 . d#5 . b4 - a4 - f#4 - . .', drums: 'k.h.k.hh' },
  shots: [
    { seconds: 6.6, from: { at: [1.45, 1.9, 19], look: [-0.4, 1.0, -4], fov: 68 }, to: { at: [1.45, 1.7, 11], look: [-0.4, 1.0, -8], fov: 64 },
      say: 'Halfway to Lisbon, in the middle of the night, lightning hit the nose of your plane.' },
    { seconds: 5.6, from: { at: [0.1, 4.6, -21.4], look: [-1.6, 3.4, -23.4], fov: 64 }, to: { at: [0, 4.5, -22], look: [-1.8, 3.4, -23.2], fov: 58 },
      say: 'Fumes put both pilots to sleep. They\'re on oxygen, and they\'ll be fine.' },
    { seconds: 5.6, from: { at: [0, 4.7, -24.9], look: [0, 4.0, -28], fov: 66 }, to: { at: [0, 4.6, -25.6], look: [0, 4.0, -28], fov: 62 },
      say: 'The autopilot holds her straight, but it\'s lost, and one tank is leaking.' },
    { seconds: 5.2, from: { at: [0.3, 1.8, -23.8], look: [2.1, 1.1, -25.4], fov: 58 }, to: { at: [0.8, 1.7, -24.1], look: [2.1, 1.15, -25.4], fov: 52 },
      say: '“I need volunteers at the front of the plane. Now, please. Calmly.”', who: 'Mags, the purser' },
    { seconds: 5.8, from: { at: [0.25, 4.55, -25.5], look: [0, 3.3, -26.9], fov: 60 }, to: { at: [0.1, 4.5, -25.9], look: [0, 3.3, -27.1], fov: 54 },
      say: 'Fix what broke, find out where you are, and it can land itself on Kestrel Island.' },
    { seconds: 6.2, from: { at: [1.5, 2.0, 6.5], look: [-1, 1.2, -4], fov: 68 }, to: 'you',
      say: 'You\'ll need the whole plane: the cockpit, the cabin and the holds below. Split up, and keep talking.' },
  ],
  first: () => 'Start with Mags in the forward galley: walk up the aisle to the front',
  story: [
    'Lightning hit Aurora Air 88 over the North Atlantic. Both pilots are asleep on oxygen (they\'ll be fine), the airplane doesn\'t know where it is, and one fuel tank is leaking. You\'re the volunteers.',
    'Your goal: give the autopilot what it needs to land itself on Kestrel Island: power, fuel, a position and a heading, the landing system, the wheels, the flaps and everyone strapped in.',
    'The airplane has three decks. Mags runs the cabin, Winnie in seat 2A knows navigation, and Theo upstairs knows this airplane by heart. Things often need one of you in the cockpit and another somewhere else.',
  ],
});
