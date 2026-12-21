// Red-Eye (map 15): the airplane, its systems and the words. Shared by the rules (rules.js), the
// world (world.js) and the client (client.js). The design is design/maps/15-red-eye.md.
// Units are meters; +x is the right (starboard) side, -z toward the nose, y up. Three decks:
// the upper deck (floor 2.9), the main deck (floor 0) and the lower deck (floor -2.4).

// ----- The decks -----
export const MAIN = { x0: -3.25, x1: 3.25, z0: -28, z1: 30, floor: 0, ceil: 2.45 };
export const UPPER = { x0: -2.4, x1: 2.4, z0: -28, z1: -10, floor: 2.9, ceil: 4.9 };
export const LOWER = { x0: -2.6, x1: 2.6, z0: -28, z1: 20, floor: -2.4, ceil: -0.35 };
export const WING_BOX = { z0: -5, z1: 5 }; // solid on the lower deck: the holds don't connect
export const STAIR = { x0: -0.9, x1: 0.9, zBottom: -11.6, zTop: -15.6, steps: 10 };
export const NET = { x: 0, z0: 5, z1: 10 }; // the cargo net down the middle of the aft hold

// Which part of the plane an eye position is in
export function roomAt([x, y, z]) {
  if (y > 3.6) {
    if (z < -24.6) return 'cockpit';
    if (z < -20.5) return 'crewrest';
    return 'lounge';
  }
  if (y < -0.3) {
    if (z < -22) return 'bay';
    if (z < WING_BOX.z0) return 'fwdhold';
    return 'afthold';
  }
  if (z < -23) return 'galley';
  if (z < -17) return 'business';
  if (z < -9.5) return 'stairs';
  if (z < 22.5) return 'economy';
  return 'aftgalley';
}
export const ROOM_NAMES = {
  cockpit: 'the cockpit', crewrest: 'the crew rest', lounge: 'the upper lounge', galley: 'the forward galley', business: 'business class',
  stairs: 'the stair', economy: 'economy', aftgalley: 'the aft galley', bay: 'the avionics bay', fwdhold: 'the forward hold', afthold: 'the aft hold',
};

// ----- Places (feet positions unless said) -----
export const MAGS = [2.1, 0, -25.4];
export const MANIFEST = [-2.55, 1.0, -26.2];
export const HATCH_FWD = [0, 0, -25.6]; // the galley's floor hatch
export const HATCH_FWD_DOWN = [0, -2.4, -24.6]; // where the ladder puts you in the avionics bay
export const HATCH_FWD_UP = [0, 0, -24.3];
export const HATCH_AFT = [1.45, 0, 12.6]; // in the right aisle, row 31
export const HATCH_AFT_DOWN = [1.4, -2.4, 13.6];
export const HATCH_AFT_UP = [1.45, 0, 13.6];
export const WINNIE = [-2.8, 0, -19.4];
export const THEO = [2.1, 2.9, -18.2];
export const PICKLE = [1.7, -2.4, -21.0];
export const BREAKER_WALL = { x: -2.55, z0: -27.6, z1: -23.0, y0: -1.95, y1: -0.65 }; // its face, in the bay
export const TOOLKIT = [2.15, -2.4, -26.6];
export const NOSE_HANDLE = [1.0, -1.3, -27.9];
export const NOSE_VIEWER = [-0.9, -2.4, -27.0];
export const GEAR_HANDLES = { left: [-2.25, -1.3, 5.1], right: [2.25, -1.3, 5.1] };
export const GEAR_VIEWERS = { left: [-1.45, 0, 6.3], right: [1.45, 0, 6.3] };
export const COCKPIT = { mcp: [0, 4.05, -27.3], eicas: [0, 3.55, -27.4], rmi: [-0.62, 3.55, -27.4], radios: [0, 3.55, -26.1], fuel: [0, 4.75, -26.5], chartTable: [1.9, 3.75, -25.6], chartWall: [-1.45, 4.0, -24.68], placard: [1.25, 4.15, -24.68], yoke: [-0.62, 3.7, -27.0] };
export const FLIGHT_BAG = [-1.6, 2.9, -20.95];
export const JACKET = [-0.95, 3.95, -20.62];
export const BUNKS = { capt: [-1.75, 2.9, -22.6], fo: [1.75, 2.9, -22.6] };
export const INTERPHONES = { fwd: [3.2, 1.45, -25.9], aft: [3.2, 1.45, 24.0] };
export const NEAR = 2.4;

// ----- Seats -----
// Economy rows 10 to 40 (A B · C D E · F G), business rows 1 and 2 (A B · C D · E F), the two
// pilots' seats. Seat ids are '12C', '1A', 'capt', 'fo'. at: feet, where you sit.
export const ECON_X = { A: -2.85, B: -2.25, C: -0.6, D: 0, E: 0.6, F: 2.25, G: 2.85 };
export const BIZ_X = { A: -2.75, B: -2.0, C: -0.4, D: 0.4, E: 2.0, F: 2.75 };
export const rowZ = (row) => (row <= 2 ? -21.6 + (row - 1) * 2.2 : -8 + (row - 10) * 0.95);
export const SEATS = {};
for (let r = 1; r <= 2; r++) for (const [l, x] of Object.entries(BIZ_X)) SEATS[`${r}${l}`] = { at: [x, 0, rowZ(r) - 0.15], row: r, deck: 'main' };
for (let r = 10; r <= 40; r++) for (const [l, x] of Object.entries(ECON_X)) SEATS[`${r}${l}`] = { at: [x, 0, rowZ(r) - 0.1], row: r, deck: 'main' };
SEATS.capt = { at: [-0.62, 2.9, -26.3], deck: 'upper', pilot: true };
SEATS.fo = { at: [0.62, 2.9, -26.3], deck: 'upper', pilot: true };
// Seats with a passenger in them (asleep, reading, worried, knitting...). Winnie is 2A.
const busy = ['1B', '1C', '2A', '2D', '2F'];
for (let r = 10; r <= 40; r++) {
  const letters = Object.keys(ECON_X);
  for (let i = 0; i < letters.length; i++) if (((r * 7 + i * 5) % 11) < 2 || ((r * 3 + i) % 13) === 0) busy.push(`${r}${letters[i]}`);
}
export const BUSY = Object.freeze([...new Set(busy)].filter((s) => SEATS[s]));
export const SIT_REACH = 1.6;
export const BRACE_REACH = 1.0; // seated means within this of your seat

// ----- The circuit breakers: rows A to H, columns 1 to 10 -----
export const BREAKER_ROWS = 'ABCDEFGH';
export const BREAKER_COLS = 10;
export const NEEDED = { C4: 'ADF', F7: 'ILS RECEIVER', B9: 'AUTOPILOT B', E2: 'FUEL XFEED', H5: 'GEAR ALT EXT', D8: 'FLAP MOTOR' };
export const FAULTS = { A3: 'WX RADAR', B8: 'AUTOPILOT A', C6: 'NAV DISPLAY L', G1: 'SATCOM', E9: 'HF RADIO' };
export const SHED = { D1: 'GALLEY OVENS FWD', D2: 'GALLEY OVENS AFT', G6: 'IFE SCREENS' };
export const POPPED = Object.freeze([...Object.keys(NEEDED), ...Object.keys(FAULTS), ...Object.keys(SHED)]);
export const SYSTEM = { adf: 'C4', ils: 'F7', apB: 'B9', xfeed: 'E2', gearAlt: 'H5', flaps: 'D8' };
const FILLER = [
  'CABIN LIGHTS FWD', 'CABIN LIGHTS AFT', 'READING LIGHTS', 'LAV SMOKE DET', 'WATER HEATER', 'COFFEE MAKER 1', 'COFFEE MAKER 2', 'CHILLER',
  'PA AMPLIFIER', 'INTERPHONE', 'CVR', 'FDR', 'CLOCK CAPT', 'CLOCK F/O', 'STBY COMPASS LT', 'WIPER L', 'WIPER R', 'WINDOW HEAT L',
  'WINDOW HEAT R', 'PROBE HEAT 1', 'PROBE HEAT 2', 'TAT PROBE', 'ICE DET', 'WING ANTI-ICE', 'ENG ANTI-ICE 1', 'ENG ANTI-ICE 2',
  'ENG ANTI-ICE 3', 'ENG ANTI-ICE 4', 'LOGO LIGHTS', 'NAV LIGHTS', 'STROBES', 'BEACON', 'LANDING LT L', 'LANDING LT R', 'TAXI LT',
  'CARGO SMOKE', 'CARGO HEAT', 'CARGO DOOR IND', 'PACK 1', 'PACK 2', 'PACK 3', 'RECIRC FAN', 'TRIM AIR', 'OUTFLOW VALVE', 'APU START',
  'APU FUEL', 'HYD PUMP 1', 'HYD PUMP 4', 'BRAKE TEMP', 'TIRE PRESS', 'STEERING', 'STALL WARN 1', 'STALL WARN 2', 'GPWS', 'TCAS',
  'TRANSPONDER 1', 'TRANSPONDER 2', 'VHF 1', 'VHF 2', 'DME', 'VOR', 'RADIO ALT', 'IRS L', 'IRS R', 'FMC L', 'FMC R',
];
export const BREAKER_NAMES = {};
{
  let k = 0;
  for (const r of BREAKER_ROWS) for (let c = 1; c <= BREAKER_COLS; c++) {
    const code = `${r}${c}`;
    BREAKER_NAMES[code] = NEEDED[code] ?? FAULTS[code] ?? SHED[code] ?? FILLER[k++ % FILLER.length];
  }
}

// ----- Fuel -----
export const FUEL_START = 90; // minutes of flying at the strike
export const LEAK_RATE = 1.7; // minutes of fuel per minute while it leaks
export const PUMPS = ['m1', 'm2', 'm3', 'm4', 'c1', 'c2'];
export const VALVES = ['x1', 'x2', 'x3', 'x4'];
export const FUEL_START_CONFIG = { m1: true, m2: true, m3: true, m4: true, c1: false, c2: false, x1: false, x2: false, x3: false, x4: false };
export const TANKS = ['RES 1', 'MAIN 1', 'MAIN 2', 'CENTER', 'MAIN 3', 'MAIN 4', 'RES 4'];

// ----- The baggage -----
export const CONTAINERS = {
  '3318': { side: -1, z: -19.6, bags: ['blue hard case', 'duffel bag', 'stroller'] },
  '7014': { side: 1, z: -19.6, bags: ['green tartan suitcase (tag: HALE/RONALD MR · AU 488312)', 'golf bag', 'cooler'] },
  '4107': { side: -1, z: -15.6, bags: ['green tartan suitcase (tag: HALL/WENDY MS · AU 481823)', 'guitar case', 'backpack'] },
  '7104': { side: 1, z: -15.6, bags: ['red suitcase', 'surfboard bag'], winnie: true },
  '1704': { side: -1, z: -11.6, bags: ['cardboard box of books', 'two backpacks', 'a cello'] },
  '0417': { side: 1, z: -11.6, bags: ['silver suitcase', 'ski bag'] },
  '7140': { side: -1, z: -7.6, bags: ['plaid suitcase (tag: HALE/WINSTON MR · AU 488231)', 'box of oranges'] },
  '4071': { side: 1, z: -7.6, bags: ['wedding cake box (FRAGILE!)', 'yellow suitcase'] },
};
export const CONTAINER_X = 1.55;
export const containerAt = (id) => { const c = CONTAINERS[id]; return [c.side * CONTAINER_X, -2.4, c.z]; };
export const WINNIE_BAG = '7104';
export const MANIFEST_LINES = [
  'AURORA AIR 88 · YHZ-LIS · NOV 21 · HOLD LOADING (FWD)',
  'NAME                  SEAT   TAG          ULD',
  'ABARA/OBI MR          33C    AU 480127    AKE 3318',
  'COSTA/LUISA MS        12A    AU 482206    AKE 4071',
  'DUBOIS/MARC MR        27F    AU 483391    AKE 0417',
  'HALE/RONALD MR        31F    AU 488312    AKE 7014',
  'HALE/WINIFRED MRS     2A     AU 488213    AKE 7104',
  'HALE/WINSTON MR       38B    AU 488231    AKE 7140',
  'HALL/WENDY MS         18C    AU 481823    AKE 4107',
  'IVERSEN/TORA MS       14E    AU 484410    AKE 1704',
  'KOWALSKI/JAN MR       22G    AU 485522    AKE 3318',
  'MBEKI/ZOLA MS         1C     AU 486604    AKE 4071',
  'NAKAMURA/THEO MSTR    UD 4   AU 487735    AKE 0417',
  'PICKLE (CORGI)        --     AU 489000    LIVE ANIMAL · FWD HOLD',
  'SATO/KEN MR           36A    AU 487021    AKE 1704',
  'VEGA/ROSA MS          24D    AU 489117    AKE 7140',
];

// ----- The radio compass (ADF) and Winnie's chart -----
// Chart squares: columns A to J west to east, rows 1 to 10 north to south. Positions are in
// squares from the top-left corner.
export const ADF_MIN = 190, ADF_MAX = 535;
export const BEACONS = {
  FAR: { name: 'Farol Rock', khz: 291, at: [2.2, 6.5] },
  GNB: { name: 'Gannet Bank', khz: 415, at: [5.6, 1.8] },
  CRV: { name: 'Corvo Station', khz: 338, at: [8.6, 2.4] },
  WX: { name: 'a weather buoy', khz: 478, at: null }, // not on the chart; its needle wanders
};
export const PLANE = [4.4, 3.6];
export const KESTREL = [7.3, 7.6];
export const FIX = 'E4';
export const bearing = (from, to) => (Math.round((Math.atan2(to[0] - from[0], from[1] - to[1]) * 180) / Math.PI) + 360) % 360;
export const HEADING = bearing(PLANE, KESTREL); // 144
export const HEADING_SLACK = 7;
export const square = ([x, y]) => `${'ABCDEFGHIJ'[Math.floor(x)]}${Math.floor(y) + 1}`;
export const tuned = (khz) => Object.keys(BEACONS).find((id) => Math.abs(BEACONS[id].khz - khz) <= 2) ?? null;
export const MORSE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};

// ----- The approach into Kestrel Island -----
export const APPROACH = { nav: 109.3, crs: 263, alt: 3000, flaps: 30, autobrake: 3, baro: 997, atis: 127.25 };
export const FLAP_STOPS = [0, 1, 5, 15, 20, 25, 30];
export const AUTOBRAKE_STOPS = ['OFF', 1, 2, 3, 4, 'MAX'];
export const BAG_CODE = '824';
export const REGISTRATION = 'N428AU';
export const GEAR_WINDOW = 1500; // ms: both main gear handles together
export const MCP_START = { nav: 108.0, crs: 0, hdg: 82, alt: 35000, baro: 1013 };

// ----- What you can carry (one thing each) -----
export const ITEMS = {
  card: { name: 'Mags\'s crew key card', short: 'Crew card' },
  thandle: { name: 'the T-handle', short: 'T-handle' },
  chartcase: { name: 'Winnie\'s chart case', short: 'Chart case' },
  approach: { name: 'the Kestrel approach chart', short: 'Approach chart' },
};

// ---------- Words ----------
export const PA_START = 'DING-DONG. "Ladies and gentlemen, this is your purser. I need volunteers at the front of the plane. Now, please. Calmly. Everyone else: seat belts on, and thank you." That\'s you. Head forward to the galley and find Mags.';
export const MAGS_HELLO = [
  'Magdalena "Mags" Ferreira, the purser: steady voice, tight smile, uniform scarf a little crooked.',
  '"Thank you. Okay. Here\'s where we are. Lightning hit the nose at 2:14. Something scorched in the avionics bay under our feet, and the fumes got into the cockpit. Captain Okafor and First Officer Rao are out cold. They\'re breathing, they\'re on oxygen, they\'re asleep in the crew-rest bunks upstairs, and they\'re going to be fine. But nobody is flying this airplane except the standby autopilot, and it doesn\'t know where we are."',
  '"I can\'t fly it. But I know who on board knows things. Mrs. Hale in 2A was an airline navigator. The boy upstairs, Theo, knows this airplane better than I do. And there\'s you."',
  '"This is my crew key card. The hatch in the floor here goes down to the avionics bay. Kestrel Island has a runway and the A-900 can land itself there, if we give it everything it needs. Call me on any interphone if you\'re stuck (H). Go."',
];
export const MAGS_LINES = [
  'Mags: "The cockpit\'s up the stair, past the lounge and the crew rest. The pilots\' checklists are in Theo\'s book, apparently (B)."',
  'Mags, quietly: "I\'ve been flying twenty-two years. This is a first. We\'ve got this."',
  'Mags: "Fuel\'s the clock. Every minute we\'re not pointed at Kestrel, we\'re burning it."',
  'Mags, on the PA: "Folks, we\'re working on it. Stay in your seats. Pickle the corgi says hi." Somewhere below, a muffled bark.',
];
export const WINNIE_HELLO = [
  'Winifred "Winnie" Hale, 84, cardigan, reading glasses on a chain, wide awake.',
  '"Navigator. Pan American, 1961 to 1974. Before satellites, before computers. Twelve hours over this very ocean with a sextant, a radio compass and a sharp pencil."',
  '"No GPS? Then we do it the old way. Find three radio beacons with the radio compass, note the bearing to each, draw the lines on a chart. Where they cross, that\'s us."',
  '"My chart case is in my suitcase in the hold. Green tartan. I never fly without it, and my grandson laughs at me every time. Who\'s laughing now?"',
];
export const WINNIE_LINES = [
  'Winnie: "A radio beacon spells its name in Morse code, over and over. The frequencies change over the years. The call letters never do."',
  'Winnie: "The needle points AT the station. So the line you draw runs from the station along that bearing, back toward us."',
  'Winnie: "Three lines. Two can lie to you. Three never do."',
  'Winnie: "When you know where we are, the plotter tells you the heading to Kestrel. Click two points on the chart."',
  'Winnie: "A weather buoy\'s needle wanders about like a lost dog. Ignore it."',
];
export const THEO_HELLO = [
  'Theo Nakamura, 11, in dinosaur pajamas, clutching a fat, battered book: "The Spotter\'s Guide to the Aurora A-900."',
  '"Is it true? The pilots? Okay. Okay okay okay. I can help. I\'ve read this four times. It\'s got the actual checklists! Lightning strike, fuel, gear, autoland, all of it."',
  '"Here, borrow it. Press B. Bring it back after, though. It\'s signed."',
];
export const THEO_LINES = [
  'Theo: "Engines are numbered left to right, looking forward. One and two on the left wing, three and four on the right."',
  'Theo: "Each engine drinks from its own main tank. The center tank feeds anybody whose crossfeed is open."',
  'Theo: "The A-900 can autoland! It just needs the ILS. That\'s the landing radio beam."',
  'Theo: "If the gear won\'t come down normally, there\'s handles in the holds. It\'s on the gear page."',
  'Theo: "Wingtip vapor is normal. Fuel mist isn\'t."',
];
export const PILOTS = {
  capt: 'Captain Adaeze Okafor, asleep in the lower bunk under a blanket, an oxygen mask over her nose and mouth. She\'s breathing slowly and steadily. Her four stripes are on the jacket on the hook.',
  fo: 'First Officer Dev Rao, asleep in the other bunk, oxygen mask on, snoring very softly. One sock has rockets on it.',
};
export const JACKET_NOTE = 'In the captain\'s jacket pocket, a sticky note in different handwriting: "Combo = the registration, backward. Stop asking me. D."';
export const PICKLE_LINES = ['Pickle the corgi, in her travel crate: WOOF. Tail going like a propeller.', 'Pickle presses her nose to the crate door and sneezes.', 'Pickle sits very straight, as if to say: I would also like to help.'];
export const PASSENGER_LINES = [
  'A passenger in a sleep mask snores gently, neck pillow askew.',
  'A woman knitting a very long scarf: "You\'re one of the volunteers? Good luck, dear."',
  'A man clutching a paper bag: "I\'m fine. I\'m fine. Is it bumpy? It\'s bumpy."',
  'Two kids under one blanket, playing cards by flashlight-app glow: "Go fish."',
  'A businessman, laptop closed: "No Wi-Fi either, huh."',
  'A grandpa, wide awake: "Lightning hits planes all the time. They\'re built for it." He nods to himself.',
];
export const ATIS = 'This is Kestrel Island information Echo, zero three five zero Zulu. Wind two four zero at two five, gusting four zero. Visibility three kilometers in heavy rain. Broken six hundred, overcast one thousand two hundred. Temperature one two, dew point one one. Q N H, nine nine seven. ILS approach runway two six in use. Runway wet. Advise on initial contact you have information Echo.';
export const VHF_OTHER = ['Static.', 'Atlantic Radio: "...Aurora eight eight, Atlantic Radio, how do you read?... Aurora eight eight..." They can\'t hear you.', 'Static, and a far-off ship\'s radio playing fado.'];
export const APPROACH_CHART = [
  'KESTREL ISLAND · ILS RWY 26',
  'ILS frequency 109.30 · identifier I-KST',
  'Final approach course 263°',
  'Intercept the glide path at 3000 ft',
  'Landing flaps 30 · runway 26 is short and often wet: AUTOBRAKE 3',
  'Kestrel weather broadcast (ATIS) 127.25',
  'Altimeter: set the local QNH from the ATIS',
  'Elevation 74 ft · runway 2,600 m · lighthouse 1.2 km south of the threshold',
];
export const PLACARD = `AURORA AIR · AIRCRAFT REGISTRATION ${REGISTRATION} · A-900-800 · MSN 0112`;

export const GUIDE = [
  { title: 'The A-900', lines: [
    'The Aurora A-900: two full decks, four engines, 61 people on board tonight.',
    'UPPER DECK: the cockpit (nose), the crew rest, the lounge, the stair down.',
    'MAIN DECK: the forward galley, business, the stair up, economy rows 10 to 40, the aft galley.',
    'LOWER DECK: the avionics bay (under the forward galley), the forward hold, the wing box (no way through), the aft hold (hatch in the aft cabin floor).',
  ] },
  { title: 'Lightning strike', lines: [
    'QRH 10.4 · LIGHTNING STRIKE / ELECTRICAL',
    '1. Check the EICAS for systems in FAULT. NEVER reset a breaker for a system in FAULT: the bank will trip.',
    '2. On battery power, SHED LOAD: leave the galley ovens and the IFE (entertainment) breakers OUT. Resetting them trips the bank.',
    '3. Reset, in any order: ADF · ILS RECEIVER · AUTOPILOT B · FUEL XFEED · GEAR ALT EXT · FLAP MOTOR.',
    'The breaker wall (avionics bay) is labeled by row and column only. The breaker chart is on the cockpit\'s back wall.',
  ] },
  { title: 'Fuel', lines: [
    'Tanks, left to right looking forward:  RES 1 | MAIN 1 | MAIN 2 | CENTER | MAIN 3 | MAIN 4 | RES 4',
    'Engines: 1 outboard left, 2 inboard left, 3 inboard right, 4 outboard right. MAIN 2 sits between the body and engine 2; MAIN 1 between engines 1 and 2. MAIN 3 between the body and engine 3; MAIN 4 between engines 3 and 4.',
    'Each engine is fed by its own main tank pump. With its CROSSFEED valve OPEN and a CENTER pump ON, an engine is fed from the center tank instead.',
    'LEAK: find the tank, switch its pump OFF, feed its engine from the center. Close every crossfeed you don\'t need (an open one causes an IMBALANCE).',
    'Crossfeed valves need the FUEL XFEED breaker. CHECK shows the result on the EICAS.',
    'Vapor trailing from the wingtips is normal. Mist from a wing\'s trailing edge is not: you\'ll only see it in a lightning flash.',
  ] },
  { title: 'Gear', lines: [
    'QRH 14.2 · GEAR ALTERNATE EXTENSION',
    'Requires: GEAR ALT EXT breaker.',
    '1. MAIN GEAR: pull the LEFT and RIGHT release handles in the aft hold TOGETHER (within 1.5 seconds of each other), or the gear swings back into its bay.',
    '2. Then the NOSE GEAR: the release handle in the avionics bay. Mains first, always.',
    '3. Check DOWN AND LOCKED in the gear viewers (aisle floor, row 25; avionics bay floor).',
  ] },
  { title: 'Autoland', lines: [
    'QRH 22.1 · AUTOLAND (CAT III)',
    'Needs AUTOPILOT B (A is in FAULT). The autopilot panel (MCP) is on the glareshield.',
    'Set: NAV to the ILS frequency · COURSE to the runway course · BARO to the local QNH · ALT to the intercept altitude · HDG toward the airport · FLAPS for landing (needs FLAP MOTOR) · AUTOBRAKE.',
    'Gear down and locked. Fuel leak stopped. Position known.',
    'CABIN SECURE: everyone on board seated and braced. Crew included.',
    'Then a pilot (anyone in a pilot\'s seat) presses APP.',
  ] },
  { title: 'Fun facts', lines: [
    'The A-900\'s wings hold enough fuel to fill a backyard pool.',
    'Airliners are hit by lightning about once a year each. They\'re built for it. (Usually.)',
    'The A-900 can land itself in fog so thick the pilots can\'t see the runway.',
    'This book was signed by Captain Okafor at the Halifax air show. — Theo',
  ] },
];
export const GUIDE_BEARINGS = { title: 'Winnie\'s notes', lines: [
  'In Winnie\'s neat handwriting, tucked in the chart case:',
  'A radio beacon spells its call letters in Morse, again and again. Tune the radio compass until one comes in, read the needle, and decode the letters with the card.',
  'The needle on the RMI points TO the beacon, as a bearing from north (000) clockwise. Draw that line through the beacon on the chart.',
  'Three lines cross in one square: mark it.',
  'Then the plotter: from our square to Kestrel, read the bearing. That\'s the heading.',
  'Old chart, new frequencies: the call letters are what count.',
] };

export const HINTS = [
  { id: 'start', name: 'The galley hatch', hints: [
    'Mags is in the forward galley. Talk to her.',
    'She hands over her crew key card. There\'s a hatch in the galley floor.',
    'Carry the crew card to the floor hatch in the forward galley and press E to open it, then E again to climb down.',
  ] },
  { id: 'breakers', name: 'The breakers', hints: [
    'Theo\'s guide (B) has the lightning-strike checklist. The breaker chart is on the cockpit\'s back wall, and the wall itself is in the avionics bay.',
    'Six to reset, and never one in FAULT on the EICAS, or the galley ovens, or the IFE. Someone in the cockpit reads the chart; someone in the bay pushes.',
    'Push in C4 (ADF), F7 (ILS), B9 (autopilot B), E2 (fuel crossfeed), H5 (gear alternate), D8 (flap motor). Leave A3, B8, C6, G1, E9, D1, D2 and G6 out.',
  ] },
  { id: 'leak', name: 'The fuel leak', hints: [
    'The leak only shows in a lightning flash. Look out of the windows over the wings, both sides.',
    'The mist is off the right wing, between engines 3 and 4. Theo\'s guide: that\'s MAIN 4.',
    'Fuel panel: MAIN 4 pump OFF, crossfeed 4 OPEN, a CENTER pump ON, crossfeeds 1 to 3 CLOSED, MAIN 1 to 3 ON. Press CHECK.',
  ] },
  { id: 'bag', name: 'Winnie\'s chart case', hints: [
    'Winnie\'s chart case is in her green tartan suitcase in the forward hold. Which container?',
    'The baggage manifest is on a clipboard in the forward galley. Careful: there are several Hales and Halls.',
    'HALE/WINIFRED, container AKE 7104 (right side, second from the front). Take the chart case and put it on the chart table in the cockpit.',
  ] },
  { id: 'fix', name: 'Where are we?', hints: [
    'Tune the radio compass (cockpit pedestal) from 190 to 535 kHz. Four stations come in. Decode their Morse with Winnie\'s card.',
    'FAR, GNB and CRV are on the chart; WX isn\'t (its needle wanders). Draw each bearing line through its beacon on the chart.',
    'FAR on 291 (217°), CRV on 338 (74°), GNB on 415 (34°). The lines cross in E4: mark it.',
  ] },
  { id: 'heading', name: 'The heading', hints: [
    'With your square marked, use the chart\'s plotter: click your square, then Kestrel Island.',
    'The plotter reads the bearing. Set it on the autopilot panel\'s HDG window (needs autopilot B).',
    'Heading 144.',
  ] },
  { id: 'flightbag', name: 'The flight bag', hints: [
    'The captain\'s flight bag in the crew rest has the approach chart. Three wheels.',
    'Her jacket on the hook has a note. The registration is on a placard on the cockpit\'s back wall.',
    'N428AU backward, digits only: 824.',
  ] },
  { id: 'atis', name: 'The weather', hints: [
    'The approach chart says to set BARO to Kestrel\'s QNH. Where does that come from?',
    'Tune the VHF radio (cockpit pedestal) to Kestrel\'s weather broadcast, on the approach chart.',
    'VHF 127.25: QNH 997.',
  ] },
  { id: 'gear', name: 'The gear', hints: [
    'Theo\'s guide, the gear page. The handles are in the holds, and the aft hold\'s hatch in the cabin floor needs a tool.',
    'The T-handle is in the toolkit in the avionics bay; it opens the aft hatch (right aisle, row 31). Two people pull the main handles together, then someone pulls the nose handle in the bay.',
    'With GEAR ALT EXT in: count down together and pull LEFT and RIGHT within a second and a half; then the NOSE in the avionics bay.',
  ] },
  { id: 'approach', name: 'The approach', hints: [
    'Theo\'s autoland page lists everything APP needs. Press APP from a pilot\'s seat; it tells you what\'s missing.',
    'MCP: NAV 109.30, COURSE 263, BARO 997, ALT 3000, HDG 144. Pedestal: FLAPS 30, AUTOBRAKE 3.',
    'Then EVERY volunteer sits in a seat (E on an empty one) and stays there, one in a pilot\'s seat, who presses APP.',
  ] },
];
