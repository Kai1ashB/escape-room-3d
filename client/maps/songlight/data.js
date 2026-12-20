// Songlight (map 12): the places, numbers and words. Shared by the rules (rules.js), the world
// (world.js) and the players' side (client.js). The design is design/maps/12-songlight.md.
//
// Meters, y up, the sand at y = 0. Tethys Station stands on four legs; its floor is at y = 3.
// North is -z: the intake and the teal anemones are north-west, the mast and the plankton beds
// south, past the big porthole.

export const FLOOR_Y = 3; // the station's floor (the eye is 1.6 above it)
export const INSIDE_Y = 3.5; // an eye higher than this is inside the station

// The station's rooms (x0..x1, z0..z1, inside)
export const ROOMS = {
  pool: { x0: -6, x1: -2, z0: -1.5, z1: 4, name: 'the moon pool room' },
  engine: { x0: -6, x1: -2, z0: -4, z1: -1.5, name: 'the engine nook' },
  galley: { x0: -2, x1: 6, z0: -4, z1: 0, name: 'the galley' },
  lab: { x0: -2, x1: 6, z0: 0, z1: 4, name: 'the lab' },
};
export const STATION = { x0: -6, x1: 6, z0: -4, z1: 4 };
export const POOL = { x: -4, z: 1.4, half: 0.8 }; // the hole in the floor
export const LADDER = [-4, 0, 1.4]; // under the pool, down on the sand
export const DIVE_TO = [-4, 0, 2.6]; // where you land on the sand (feet)
export const CLIMB_TO = [-4, FLOOR_Y, 3.1]; // where you climb out (feet)

// Outside
export const VALVE = [-5.6, 1.1, -4.05]; // on the north-west leg
export const GUS = [-11.5, 1.9, 0.5]; // a big, curious grouper
export const SAND = { x0: -26, x1: 26, z0: -22, z1: 30 };
export const MAST = [0, 0, 10]; // the hydrophone mast
export const SOCKET = [0, 1.3, 9.85];
export const BEDS = { x0: -9, x1: 9, z0: 14, z1: 26 }; // the plankton beds
export const HYDRO = [5.5, 22.5]; // where the hydrophone is buried
export const FIND_REACH = 1.6; // stir this close to the hydrophone to uncover it
export const NEAR = 3.5; // meters from you to a creature to hum to it or feed it
export const SONAR_CELL = 2; // the sonar's grid squares, in meters
// The sonar can't see the hydrophone's beacon itself: it hears its ping at two receivers on the
// station's south legs, and draws how far away the ping is from each, one ring at a time
export const EARS = { west: [-5.6, 3.6], east: [5.6, 3.6] };
export const range = (ear, [x, z]) => Math.round(Math.hypot(x - EARS[ear][0], z - EARS[ear][1]) * 10) / 10;

// The creatures that light up. lasts: seconds they stay lit (0: for good once woken)
export const CREATURES = {
  combs: { name: 'the comb jellies', at: [3.2, 4.15, 0.5], lasts: 0, color: '#9fe8ff', inside: true },
  teal: { name: 'the teal anemones', at: [-7.6, 0, -5.8], lasts: 20, color: '#3ff0d0' },
  pink: { name: 'the pink anemones', at: [12, 0, 2], lasts: 20, color: '#ff4fd8' },
  stars: { name: 'the brittle stars', at: [MAST[0], 2.4, MAST[2]], lasts: 0, color: '#7dffb0' },
  plankton: { name: 'the plankton', at: [0, 0.4, 20], lasts: 10, color: '#4fa8ff' },
  lantern: { name: 'Lantern', at: [-2.6, 1.9, 6.2], lasts: 0, color: '#c9d8ff' },
  // Lantern's little sister, asleep in the coral south-east: she only wakes when Lantern comes
  // to see her, and then she follows whoever isn't with Lantern (a light each)
  pip: { name: 'Pip', at: [13.5, 1.5, 14], lasts: 0, color: '#ffd6f2' },
};
export const JELLIES = ['lantern', 'pip'];
// The six lights the REEF GLOW meter counts, in its order
export const REEF = ['teal', 'pink', 'stars', 'plankton', 'lantern', 'pip'];
export const PUMPS = 4; // pumps of the tank's bubbler to wake the comb jellies

// The intake valve: twelve positions; the pump only holds pressure at one of them. The gauge
// inside reads it (only while PRIME is held).
export const VALVE_STEPS = 12;
export const VALVE_START = 2;
export const VALVE_RIGHT = 9;
// The gauge's needle, 0..100: climbs to the green band at the right turn, then past it into red
export function pressure(turn) {
  if (turn <= VALVE_RIGHT) return Math.round(8 + (turn / VALVE_RIGHT) * 64);
  return Math.min(100, 72 + (turn - VALVE_RIGHT) * 13);
}
export const GREEN = [68, 78]; // the gauge's green band

// Mira, the humpback: 10 km out at 11:00 pm, closing 0.2 km a minute; right by the station at
// 11:50, then swimming away again
export const START_CLOCK = 23 * 60; // 11:00 pm, in minutes
export const MIRA_KM = 10;
export const MIRA_SPEED = 0.2; // km a minute
export const MIRA_PASS = MIRA_KM / MIRA_SPEED; // 50 minutes
export const miraKm = (minutes) => Math.round(Math.abs(MIRA_KM - minutes * MIRA_SPEED) * 10) / 10;
export function clockText(minutes) {
  const t = Math.floor(minutes) % (24 * 60);
  const h = Math.floor(t / 60), mm = t % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
// How much of her song you caught, by how far away she was
export function catchOf(km) {
  if (km <= 1) return 'every';
  if (km <= 3) return 'most';
  return 'faint';
}

// What you can carry (one thing each)
export const ITEMS = {
  tin: { name: 'the tin of shrimp pellets', short: 'Shrimp pellets', home: 'galley' },
  hydrophone: { name: 'the hydrophone', short: 'Hydrophone', home: null }, // buried until found
};

export const in2 = (b, [x, z]) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
export function roomAt([x, y, z]) {
  if (y <= INSIDE_Y) return 'outside';
  return Object.keys(ROOMS).find((k) => in2(ROOMS[k], [x, z])) ?? 'outside';
}

// ---------- Words ----------
export const INES_RADIO = 'Ines, on the radio, through a lot of crackle: "Oh, Gus. Don\'t panic, nothing\'s wrong, the station\'s fine. But the recorder needs power, and the hydrophone\'s out on the reef: I left it in the sand by the plankton beds. My notes are on the lab board. And remember: it\'s Dark Night. No white lights outside! The reef will give you all the light you need, if you ask it nicely." Then nothing but hiss.';

export const BOARD = {
  title: 'Dark Night · Glow Count, 1997',
  intro: 'Night crew! Everything you need is on this board. Outside lights OFF all night, please: the Glow Count is tomorrow. — Ines',
  rows: [
    ['comb jellies', 'the lab tank', 'bubble the tank (pump it)', 'for good'],
    ['teal anemones', 'by the intake, NW leg', 'hum to them', '20 seconds'],
    ['pink anemones', 'east of the station', 'hum to them', '20 seconds'],
    ['brittle stars', 'up the mast', 'feed them (pellets, galley)', 'for good'],
    ['plankton', 'the beds, south', 'stir them up', '10 seconds'],
    ['Lantern (moon jelly)', 'by the ladder', 'hum to her', 'for good; follows you'],
    ['Pip (little jelly)', 'the coral, far SE', 'Lantern wakes her', 'for good; follows you'],
  ],
  notes: [
    'If the pumps stop: LOW INTAKE PRESSURE. Someone holds PRIME, someone turns the intake wheel (NW leg). Needle in the GREEN, then reset the breaker. Talk to each other!',
    'Brittle stars are shy. Too dark to find their little arms without a light, so take Lantern with you.',
    'Pip won\'t wake for us, only for Lantern. And she likes a friend of her own: one jelly each!',
    'The hydrophone is in the plankton beds. Sonar can\'t see it, only hear its ping at the two south legs: it rings how far the ping is from each. Where the rings cross, dig!',
    'Mira only comes close to a glowing reef. All six lights on the REEF GLOW meter at once!',
  ],
};

export const COMPUTER_NOTE = 'A sticky note on the monitor, in Ines\'s writing: "She always comes right up to the porthole when the reef is glowing all over. Light everything at once, then press RECORD. The REEF GLOW meter counts the six outside lights. Good luck! I.O."';

export const DISKS = 'A long shelf of floppy disks in plastic boxes: MIRA 1989, MIRA 1990, MIRA 1991... all the way to MIRA 1996. The 1997 box is empty, with a label already written: MIRA 1997, TETHYS NIGHT CREW.';

export const HINTS = [
  { id: 'lab', name: 'The dark lab', hints: [
    'The lab tank is full of comb jellies, fast asleep. What do they need that stopped with the power?',
    'The tank\'s bubbler stopped. There\'s a hand pump on the side of the tank.',
    'Pump the tank (E) four times. The comb jellies light the lab, and you can read my board.',
  ] },
  { id: 'intake', name: 'The breaker', hints: [
    'The breaker says LOW INTAKE PRESSURE. The intake is outside, on the north-west leg. One of you inside, one out.',
    'Outside, hum to the teal anemones to see the wheel. Inside, hold PRIME so the wheel will turn, and watch the gauge.',
    'Turn the wheel a click at a time while the other one holds PRIME and calls out the needle. The needle sits in the green band nine clicks on from fully shut. Then let go of PRIME and reset the breaker.',
  ] },
  { id: 'mast', name: 'The mast', hints: [
    'The hydrophone plugs into the mast south of the station, but it\'s pitch dark out there.',
    'The brittle stars on the mast wake when they\'re fed. The pellets are in the galley. And bring a light: Lantern, by the ladder.',
    'Hum to Lantern (she follows you), carry the tin of pellets out through the moon pool and feed the brittle stars at the mast.',
  ] },
  { id: 'hydrophone', name: 'The hydrophone', hints: [
    'It\'s buried in the plankton beds south of the mast. Listen for its ping.',
    'The sonar draws two rings, one from each south leg, one after the other. The hydrophone is where they cross (in the beds, not up north).',
    'Inside: watch both rings and find the square where they cross inside the beds, then call out squares ("two east, one south") until the diver\'s dot is on it. Outside: stir the plankton right there, then carry the hydrophone to the mast socket.',
  ] },
  { id: 'pip', name: 'Pip', hints: [
    'There\'s a second moon jelly asleep in the coral, far to the south-east. Humming does nothing on its own.',
    'Moon jellies wake for each other. Bring Lantern over to Pip.',
    'Both of you go out: one brings Lantern to the coral south-east, and the other one hums to Pip. She follows that one.',
  ] },
  { id: 'mira', name: 'Mira', hints: [
    'The REEF GLOW meter on the computer needs all six outside lights at once: teal, pink, stars, plankton, Lantern and Pip.',
    'The anemones last 20 seconds and the plankton only 10. Which one should you wake last?',
    'Outside: teal anemones, then pink, then run and stir the plankton. Inside: watch the meter and press RECORD the moment all six are lit.',
  ] },
];
