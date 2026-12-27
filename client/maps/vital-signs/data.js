// Vital Signs (map 13): the places, numbers and words. Shared by the rules (rules.js), the world
// (world.js) and the players' side (client.js). The design is design/maps/13-vital-signs.md.
//
// Meters, y up, the floor at y = 0. +x east, +z south. The Orbit is a racetrack ward: a loop
// corridor round the nurses' station, rooms all along the outside, and the lobby (with Harold the
// Heart) through a wide opening on the south side.

export const CEIL = 3; // the wing's ceiling
export const LOBBY_CEIL = 4.6;
export const CORE = { x0: -4, x1: 4, z0: -2.5, z1: 2.5 }; // the nurses' station island
export const LOOP = { x0: -7, x1: 7, z0: -5.5, z1: 5.5 }; // the corridor's outer edge
export const WING = { x0: -15, x1: 15, z0: -11, z1: 11 };

// The rooms (x0..x1, z0..z1)
export const ROOMS = {
  station: { ...CORE, name: 'the nurses\' station' },
  ward: { x0: -15, x1: -3, z0: -11, z1: -5.5, name: 'Ward 7' },
  labor: { x0: -3, x1: 3, z0: -11, z1: -5.5, name: 'the labor room' },
  delivery: { x0: 3, x1: 15, z0: -11, z1: -5.5, name: 'the delivery room' },
  xray: { x0: -15, x1: -7, z0: -5.5, z1: 5.5, name: 'the X-ray room' },
  pharmacy: { x0: 7, x1: 15, z0: -5.5, z1: 0, name: 'the pharmacy' },
  supply: { x0: 7, x1: 15, z0: 0, z1: 5.5, name: 'the supply room' },
  exam: { x0: -15, x1: -4, z0: 5.5, z1: 11, name: 'the exam room' },
  waiting: { x0: 4, x1: 15, z0: 5.5, z1: 11, name: 'the waiting room' },
  lobby: { x0: -8, x1: 8, z0: 11, z1: 24, name: 'the lobby' },
  neck: { x0: -4, x1: 4, z0: 5.5, z1: 11, name: 'the lobby' },
};
// The doors, each in a wall (axis 'x': a wall along x at z = at; 'z': a wall along z at x = at),
// spanning a..b. lock: what opens it (null: always open)
export const DOORS = {
  ward: { axis: 'x', at: -5.5, a: -5.8, b: -4.2, lock: null },
  labor: { axis: 'x', at: -5.5, a: -0.7, b: 0.7, lock: 'finale' },
  delivery: { axis: 'x', at: -5.5, a: 4.0, b: 6.0, lock: 'card' },
  xray: { axis: 'z', at: -7, a: -0.8, b: 0.8, lock: 'ward' },
  pharmacy: { axis: 'z', at: 7, a: -3.6, b: -2.2, lock: 'key' },
  supply: { axis: 'z', at: 7, a: 2.2, b: 3.6, lock: null },
  exam: { axis: 'x', at: 5.5, a: -6.4, b: -5.0, lock: 'ward' },
  waiting: { axis: 'x', at: 5.5, a: 5.0, b: 6.4, lock: null },
};
export const NECK = { a: -2.4, b: 2.4 }; // the wide opening from the corridor into the lobby (z = 5.5)

export const in2 = (b, [x, z]) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
export function roomAt([x, , z]) {
  if (in2(HEART, [x, z])) return 'heart';
  for (const k of ['station', 'ward', 'labor', 'delivery', 'xray', 'pharmacy', 'supply', 'exam', 'waiting', 'neck', 'lobby']) {
    if (in2(ROOMS[k], [x, z])) return k === 'neck' ? 'lobby' : k;
  }
  return in2(LOOP, [x, z]) ? 'corridor' : 'outside';
}

// ----- The patients (Ward 7). Beds along the north wall, heads to the wall -----
export const BED_X = { 1: -13.2, 2: -10.4, 3: -7.6, 4: -4.8 };
export const BED_HEAD_Z = -10.85;
export const PATIENTS = {
  1: { name: 'Mr. Cornelius Pike', short: 'Mr. Pike', age: 78, pulse: 56, sys: 142, dia: 86, asleep: true, note: 'In for a checkup. Asleep (and snoring).' },
  3: { name: 'Lucy Park', short: 'Lucy', age: 9, pulse: 88, sys: 106, dia: 68, note: 'Broken left arm, in a cast. Wide awake.' },
  4: { name: 'Bertie Holm', short: 'Bertie', age: 6, pulse: 100, sys: 96, dia: 58, note: 'Tonsils out this morning. Ice cream every hour, doctor\'s orders.' },
};
export const ROUND_BEDS = [1, 3, 4];
export const PULSE_TOL = 4; // the Nightingale takes a pulse within this many beats a minute
export const BP_TOL = 6; // and a blood pressure within this many mm of mercury
export const PULSE_SECONDS = 15; // count for 15 seconds, times four
// The wall unit: each squeeze of the bulb pumps the cuff up; the open valve lets it down slowly
export const SQUEEZE = 30; // mm of mercury a squeeze
export const CUFF_MAX = 200;
export const DEFLATE = 4; // mm a second with the valve open
export const BP_REACH = 3; // meters from the bed's wall unit to work it, or to listen at the arm
export function cuffPressure(c, now) {
  if (!c) return 0;
  if (c.since == null) return c.at;
  return Math.max(0, c.at - (DEFLATE * (now - c.since)) / 1000);
}
// Where to stand: the wall unit by the bed's head (on the bed's east side), the arm beside it
export const unitAt = (bed) => [BED_X[bed] + 0.75, 1.35, BED_HEAD_Z - 0.08];
export const armAt = (bed) => [BED_X[bed] + 0.5, 0.75, BED_HEAD_Z + 0.9];

// ----- The X-ray room -----
export const TABLE = { x: -12, z: -1.5, y: 0.82 }; // the X-ray table (long along x)
export const SLOTS = [[-12.6, -1.5], [-12, -1.5], [-11.4, -1.5]]; // up to three patients on the film
export const BOOTH = { x0: -9.6, x1: -7, z0: 2.6, z1: 5.5 }; // behind the lead wall
export const DEVELOP = 15; // seconds the processor takes
export const LIGHTBOX = [-14.88, 1.6, 2.6];
export const inBooth = ([x, , z]) => in2(BOOTH, [x, z]);

// ----- Lucy's patients (stuffed toys) -----
export const TOYS = {
  bear: { name: 'Captain Bear', short: 'Captain Bear', inside: 'a squeaker', color: '#b07a4a', bed: 0 },
  giraffe: { name: 'Noodle the giraffe', short: 'Noodle', inside: 'a long spring and a bell', color: '#e8c35a', bed: 1 },
  duck: { name: 'Duchess the duck', short: 'Duchess', inside: 'a handful of beans', color: '#f2d64a', bed: 2 },
  elephant: { name: 'Peanut the elephant', short: 'Peanut', inside: 'the pharmacy key', color: '#9aa6b8', bed: 3 },
  monkey: { name: 'Bananas the sock monkey', short: 'Bananas', inside: 'a wind-up music box', color: '#8a5a3a', bed: 4 },
  rabbit: { name: 'Mr. Whiskers the rabbit', short: 'Mr. Whiskers', inside: 'a growler that goes "MOO"', color: '#f0e6dc', bed: 5 },
};
export const KEY_TOY = 'elephant';
export const SURGERY = ['scissors', 'forceps', 'needle', 'bandage'];
export const TOOL_NAMES = { scissors: 'Scissors', forceps: 'Forceps', needle: 'Needle & thread', bandage: 'Bandage' };
export const EXAM_TABLE = [-10.5, 0.85, 8.6];

// ----- The pharmacy -----
export const BOTTLES = {
  vitk1: { label: 'VITAMIN K · 1 mg in 0.5 mL · for injection', short: 'Vitamin K 1 mg', right: true },
  vitk10: { label: 'VITAMIN K · 10 mg in 1 mL · for injection', short: 'Vitamin K 10 mg' },
  b12: { label: 'VITAMIN B12 · 1,000 mcg · for injection', short: 'Vitamin B12' },
  kcl: { label: 'K Cl (POTASSIUM CHLORIDE) · 20 mEq', short: 'Potassium chloride' },
  agno1: { label: 'SILVER NITRATE 1% · eye drops · wax ampoules', short: 'Silver nitrate 1% drops', right: true },
  agno10: { label: 'SILVER NITRATE 10% · applicator sticks · NOT FOR EYES', short: 'Silver nitrate 10% sticks' },
  saline: { label: 'SODIUM CHLORIDE 0.9% · eye wash', short: 'Salt-water eye wash' },
  bags: { label: 'PAPER BAGS · brown · lunch size', short: 'A paper bag', right: true },
};
export const RIGHT_TRAY = Object.keys(BOTTLES).filter((k) => BOTTLES[k].right);
export const SHELF = { x: 14.75, z0: -5.0, z1: -0.6 }; // the bottles along the east wall
export const TRAY_AT = [10.4, 0.98, -5.05]; // the newborn tray on the counter (north wall)

// ----- Harold the Heart (the lobby) -----
export const HEART = { x0: -6, x1: 6, z0: 13, z1: 21 };
export const HEART_CEIL = 2.6;
export const CHAMBERS = {
  ra: { x0: -6, x1: -2, z0: 13, z1: 17, name: 'the right atrium' },
  rv: { x0: -6, x1: -2, z0: 17, z1: 21, name: 'the right ventricle' },
  lungs: { x0: -2, x1: 2, z0: 13, z1: 21, name: 'the lungs' },
  la: { x0: 2, x1: 6, z0: 13, z1: 17, name: 'the left atrium' },
  lv: { x0: 2, x1: 6, z0: 17, z1: 21, name: 'the left ventricle' },
};
export const chamberAt = ([x, , z]) => Object.keys(CHAMBERS).find((k) => in2(CHAMBERS[k], [x, z])) ?? null;
// The valves: a flap you squeeze through from one chamber to the next, only while Harold is
// relaxed (open: 'relax') or squeezing ('squeeze'). to: where you come out (feet)
export const VALVES = {
  tricuspid: { from: 'ra', open: 'relax', at: [-4, 1.1, 17], to: [-4, 0, 18.2], name: 'the tricuspid valve', door: 'to the right ventricle' },
  pulmonary: { from: 'rv', open: 'squeeze', at: [-2, 1.1, 19], to: [-0.8, 0, 19], name: 'the pulmonary valve', door: 'out to the lungs' },
  mitral: { from: 'la', open: 'relax', at: [4, 1.1, 17], to: [4, 0, 18.2], name: 'the mitral valve', door: 'to the left ventricle', red: true },
  aortic: { from: 'lv', open: 'squeeze', at: [6, 1.1, 19], to: [7.1, 0, 19], name: 'the aortic valve', door: 'out to the body' },
};
export const VALVE_REACH = 3.4;
export const PODIUM = [0, 0, 11.9]; // the control podium, facing the heart
export const LUNGS_AT = [0, 1.2, 17];
export const TIN_AT = [5.0, 0, 20.2];

// ----- The nurses' station -----
export const NIGHTINGALE = [-1.2, 0, -2.05];
export const STATION_REACH = 4;
export const TELETYPE_AT = [1.7, 0, -1.15];

// ----- The punch card (the Nightingale's code) -----
export const CARD_ROWS = ['12', '11', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
export const CARD_COLS = 10;
export const SURNAME = 'DELGADO';
// The holes for one letter or digit: A to I are 12 and 1 to 9, J to R are 11 and 1 to 9, S to Z
// are 0 and 2 to 9, a digit is its own row
export function holesFor(ch) {
  const c = ch.toUpperCase();
  if (/[0-9]/.test(c)) return [c];
  const i = c.charCodeAt(0) - 65;
  if (i < 0 || i > 25) return [];
  if (i < 9) return ['12', String(i + 1)];
  if (i < 18) return ['11', String(i - 8)];
  return ['0', String(i - 16)];
}
// A whole card for a word, from the first column: [column] -> sorted rows
export const cardFor = (word) => Array.from({ length: CARD_COLS }, (_, i) => (word[i] ? holesFor(word[i]).sort() : []));
// What a punched card reads as (unknown columns read '?')
export function readCard(card) {
  let out = '';
  for (const col of card) {
    const key = [...col].sort().join(',');
    if (!key) { out += ' '; continue; }
    let ch = '?';
    for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') if (holesFor(c).sort().join(',') === key) { ch = c; break; }
    out += ch;
  }
  return out.trimEnd();
}

// ----- The delivery room -----
export const DELIVERY = { bed: [9.6, 0, -8.8], lamp: [9.6, 2.75, -8.6], incubator: [13.2, 0, -6.8], stand: [7.2, 0, -8.4], ready: [3.2, 1.4, -6.5] };

// ----- Rosa's contractions: 10 minutes apart at 10:05 pm, 1 minute apart by about 11:00 -----
export const START_CLOCK = 22 * 60 + 5; // 10:05 pm, in minutes
export const BABY_MINUTES = 55;
export const apart = (minutes) => Math.max(1, Math.round((10 - (9 * minutes) / BABY_MINUTES) * 10) / 10);
// The minutes (after the start) of each contraction, the first a minute in
export const CONTRACTIONS = (() => {
  const out = [];
  for (let t = 1; t < 240; t += apart(t)) out.push(Math.round(t * 100) / 100);
  return out;
})();
export const contractionsBy = (minutes) => CONTRACTIONS.filter((t) => t <= minutes).length;
export function clockText(minutes) {
  const t = Math.floor(minutes) % (24 * 60);
  const h = Math.floor(t / 60), mm = t % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

// ----- What you can carry (one thing each) -----
export const ITEMS = {
  steth1: { name: 'a stethoscope', short: 'Stethoscope', home: 'supply' },
  steth2: { name: 'a stethoscope', short: 'Stethoscope', home: 'supply' },
  supcard: { name: 'Opal\'s supervisor card', short: 'Supervisor card', home: null },
  key: { name: 'the pharmacy key', short: 'Pharmacy key', home: null },
  tray: { name: 'the newborn tray', short: 'Newborn tray', home: null },
  ...Object.fromEntries(Object.entries(TOYS).map(([k, t]) => [k, { name: t.name, short: t.short, home: 'lucy', toy: true }])),
  ...Object.fromEntries(Object.entries(BOTTLES).map(([k, b]) => [k, { name: b.short, short: b.short, home: 'shelf', bottle: true }])),
};
export const isSteth = (id) => id === 'steth1' || id === 'steth2';

// ---------- Words ----------
export const TELETYPE = {
  lockout: 'NIGHTINGALE 7 · JUNIPER HILL GENERAL · ORBIT WING\nPOWER FAULT 22:04\n*** LOCKOUT ***\nALL WARD DOORS SECURED\nINSERT SUPERVISOR CARD TO CONTINUE',
  round: 'SUPERVISOR: O. BRIGGS, R.N. · ACCEPTED\n22:00 ROUND NOT RECORDED\nENTER PULSE AND BLOOD PRESSURE\nBEDS 1, 3, 4\nWARD DOORS STAY SECURED UNTIL ROUND IS IN',
  ward: '22:00 ROUND RECORDED · THANK YOU\n*** WARD MODE ***\nX-RAY · OPEN\nEXAM · OPEN\nPHARMACY · KEY LOCK (NOT MINE)\nDELIVERY · STERILE · ADMISSION CARD REQUIRED',
};

export const OPAL_FIRST = 'Nurse Opal, over the intercom, calm as anything: "Volunteers? It\'s Opal. Don\'t worry about us: Rosa\'s doing beautifully, and this baby is in a hurry. But that silly machine has locked me in, and Dr. Lindqvist is stuck in the fog. I can\'t leave Rosa, so it\'s up to you. I\'m sending my supervisor card down the tube now. Put it in the Nightingale, do whatever it asks, and get my delivery room open and ready. There\'s a Pocket Guide on the desk (B). You\'ll be wonderful."';
export const DOCTOR_CALL = 'Dr. Lindqvist, on a crackly line from a diner: "Theo Lindqvist here. I\'m at the Starlite on Route 9 and I can\'t see the end of my own car. Opal says Rosa\'s going like a train! Right: my order for the newborn tray is on the spike in the pharmacy. The delivery room wants the lamp on, the incubator warming and the tray on the stand. You\'ll do fine. I\'ll be there the minute this lifts. Probably for the cake."';
export const ORDER = ['Newborn tray, Delgado.', '1) Vit. K 1 mg IM', '2) AgNO₃ 1% gtt ii OU', '3) Pt\'s husband: 1 paper bag p.r.n.', '— T. L.'];

export const GUIDE = [
  { title: 'Welcome, volunteer!', lines: ['Thank you for giving your time to Juniper Hill General. This little guide explains every tool you\'ll see on the Orbit Wing. You don\'t need to know anything about medicine: just read the page, then try it.', 'Ask the nurse if you\'re ever unsure.'] },
  { title: 'Taking a pulse', lines: ['Your pulse is your heartbeat, felt in the wrist.', 'Hold the patient\'s wrist (E) and count the beats for 15 seconds. Multiply by four: that\'s beats per minute.', 'Hearts beat faster in children, and slower in someone fast asleep. Both are quite normal.'] },
  { title: 'Taking a blood pressure', lines: ['Blood pressure is two numbers, like 120 over 80. You need two people.', 'ONE works the wall unit: squeeze the bulb to pump the cuff up past 180, then open the valve so the silver column falls slowly. Only they can see the column.', 'THE OTHER wears a stethoscope at the patient\'s arm. At first: silence. Then thumps. Then silence again.', 'The column\'s reading at the FIRST thump is the top number. The reading when the thumps STOP is the bottom number. Say "now!" both times.'] },
  { title: 'X-rays', lines: ['An X-ray sees through soft things to the hard things inside.', 'The film lies under the table. Lay the patient on it, then everybody leaves the table side of the room: staff stand behind the lead wall in the booth, because they take a great many pictures.', 'Press EXPOSE in the booth. The processor takes 15 seconds; then the film goes up on the light box.'] },
  { title: 'Reading a prescription', lines: ['Doctors write in a shorthand from Latin. A few you\'ll see:', 'IM: a shot into a muscle · gtt: drops · ii: two · OU: both eyes · p.r.n.: as needed · stat: right now · mg: milligram (a thousandth of a gram) · mcg: microgram (a thousandth of a milligram)', 'Chemistry shorthand: K is potassium, AgNO₃ is silver nitrate, NaCl is salt.', 'Every newborn gets a shot of vitamin K and silver nitrate drops in both eyes (1% only: stronger is for warts, never for eyes!).'] },
  { title: 'Harold the Heart', lines: ['Harold is our walk-in heart. Go in where the blood comes home (the big blue door) and follow it all the way round!', 'Harold has four rooms: two atria on top, two ventricles below. His doors are valves, and they only open one way, at one moment:', 'When Harold RELAXES (dub): the doors from the top rooms down to the bottom rooms open.', 'When Harold SQUEEZES (lub): the doors OUT of the bottom rooms open, and the doors between top and bottom slam shut.', 'The right side sends blue blood to the lungs to pick up air. Only red blood goes down the left side, and the left ventricle is Harold\'s strongest room: it pushes blood all the way round your body.'] },
  { title: 'The Nightingale 7', lines: ['Our electronic brain logs the rounds, prints the charts and works the ward locks. It reads punched cards: the keypunch at the station punches them.', 'If it ever stops, the nurse in charge can restart it with her supervisor card.', 'The full card code is in the operator\'s manual (the one with the cartoons).'] },
];

export const MANUAL = {
  title: 'NIGHTINGALE 7 · OPERATOR\'S MANUAL',
  lines: [
    'Chapter 4 · Talking to Nightie! Nightie reads cards with holes in. Every column is one letter or one number.',
    'A NUMBER is one hole, in its own row (0 to 9).',
    'A LETTER is two holes in the same column: a ZONE hole (the 12, 11 or 0 row) and a DIGIT hole (1 to 9).',
    'A to I: the 12 row and 1 to 9 (A is 12 and 1, B is 12 and 2... I is 12 and 9).',
    'J to R: the 11 row and 1 to 9 (J is 11 and 1... R is 11 and 9).',
    'S to Z: the 0 row and 2 to 9 (S is 0 and 2... Z is 0 and 9).',
    'Admitting a patient to the delivery room: punch the SURNAME from column 1, and feed the card into the reader by the delivery-room doors. (Nightie checks it against today\'s list.)',
  ],
};

export const TEDDY_POSTER = 'A poster in crayon, taped to the wall: "TEDDY SURGERY by Dr. Lucy Park. 1. SCISSORS (open him up gently). 2. FORCEPS (take out the bad thing). 3. NEEDLE AND THREAD (sew him up). 4. BANDAGE (and a kiss better). NO SURGERY WITHOUT AN X-RAY!!"';

export const LUCY_LINES = {
  hello: 'Lucy waves her cast at you: "Are you real doctors? I\'m a doctor too. I\'ve got six patients. Do you want to see my cast? Everybody signed it except the night nurse."',
  key: 'Lucy goes pink. "Ohhh. The key. I took it this afternoon to keep it SAFE, so I sewed it inside one of my patients. I\'m not telling which! You\'re doctors. Doctors FIND OUT." She thinks. "Okay, one clue. The one with the key never forgets."',
  xray: '"You can\'t operate without an X-ray!" Lucy says. "That\'s the RULE."',
  done: 'Lucy hugs her bandaged patient. "You were very brave," she tells him. She gives you all a gold sticker: I WAS BRAVE AT JUNIPER HILL.',
};
export const BERTIE_LINES = {
  hello: 'Bertie, through a spoonful of ice cream: "I\'ve got no tonsils. Want to see?" He opens wide. There\'s nothing to see but ice cream.',
  tin: 'Bertie, very proud: "I borrowed the robot\'s comic book. The one with the cartoons. I hid it in Harold, in my treasure tin. In his STRONGEST room. Nobody will EVER find it."',
  done: 'Bertie: "You found my treasure! Did you see the marbles?"',
};
export const MANNY_LINES = [
  'Manny Delgado stops pacing just long enough to shake your hand. His hospital bracelet says DELGADO, MANUEL · VISITOR. "Is she okay? Is the baby here? It\'s not here. Okay. Okay. I\'m fine."',
  '"Rosa said she\'d be fine. She\'s ALWAYS fine. I\'m the one who\'s not fine." He sits down, then stands up. "Is there coffee? There\'s no coffee. The machine took my dime."',
  '"We picked names. Stella for a girl, Leo for a boy. Or the other way round. No. That way."',
];
export const PIKE_LINES = ['Mr. Pike is fast asleep, snoring like a foghorn. Somehow it fits the night.', 'Mr. Pike murmurs "steady as she goes" in his sleep, and snores on.'];
export const OPAL_CONTRACTION = [
  'Through the labor-room door: "That\'s it, Rosa. Breathe in... and out. Lovely!"',
  'Opal, through the door: "Big breath, honey. You\'re doing beautifully."',
  'Rosa, through the door, between puffs: "Tell Manny... I\'m FINE!"',
  'Opal: "Wonderful. That one\'s done. Have some ice chips."',
  'Rosa, laughing between breaths: "Is that delivery room open yet?"',
];

export const HINTS = [
  { id: 'lockout', name: 'The Nightingale', hints: [
    'Try the intercom on the desk: the labor room. Opal has something for you.',
    'Opal sends her supervisor card down the pneumatic tube. Take it out of the tube station\'s basket.',
    'Put the supervisor card in the Nightingale (E on the computer while you carry it).',
  ] },
  { id: 'round', name: 'The 10 pm round', hints: [
    'The Nightingale wants a pulse and a blood pressure for beds 1, 3 and 4. The Pocket Guide (B) explains both.',
    'Pulse: hold the patient\'s wrist for 15 seconds, count, times four. Blood pressure: one at the wall unit watching the column, one with a stethoscope (supply room) at the arm, listening.',
    'Pump past 180, open the valve, and the listener says "now" at the first thump (the top number) and when the thumps stop (the bottom). Then enter all three beds at the Nightingale.',
  ] },
  { id: 'toys', name: 'Lucy\'s patients', hints: [
    'Ask Lucy about the pharmacy key. She hid it in one of her six stuffed animals.',
    'Lucy won\'t allow an operation without an X-ray. Carry patients to the X-ray table, clear the room (the booth is safe), and press EXPOSE in the booth.',
    'It\'s Peanut the elephant (elephants never forget). X-ray him, then at the exam table: scissors, forceps, needle and thread, bandage.',
  ] },
  { id: 'tray', name: 'The newborn tray', hints: [
    'Dr. Lindqvist\'s order is on the spike in the pharmacy. The Pocket Guide\'s prescription page explains his shorthand.',
    'Three things: vitamin K (the 1 mg one), silver nitrate drops (the 1%, for eyes), and something for Manny. Watch out for potassium (K) and the 10% sticks.',
    'Put Vitamin K 1 mg, Silver nitrate 1% drops and a paper bag on the tray, nothing else, then seal it and carry it to the delivery room.',
  ] },
  { id: 'heart', name: 'Harold the Heart', hints: [
    'Bertie hid the Nightingale\'s manual inside Harold the Heart, in "his strongest room": the left ventricle (it\'s on Harold\'s sign).',
    'Harold\'s valves only open at the right moment. One person holds or lets go of the SQUEEZE lever at the podium; the others squeeze through the flaps inside.',
    'In at the blue door. Relax: down to the right ventricle. Squeeze: out to the lungs. Breathe in (you turn red). Into the left atrium. Relax: down to the left ventricle. The tin is there. Squeeze: out through the aorta.',
  ] },
  { id: 'card', name: 'Rosa\'s card', hints: [
    'The delivery room\'s reader wants a punched card with the patient\'s surname. The keypunch is at the station.',
    'The card code is in the Nightingale\'s manual (Bertie hid it in Harold). Each letter is two holes in one column.',
    'DELGADO: D is 12 and 4, E is 12 and 5, L is 11 and 3, G is 12 and 7, A is 12 and 1, D is 12 and 4, O is 11 and 6. Columns 1 to 7, then feed it at the delivery-room doors.',
  ] },
  { id: 'ready', name: 'Ready!', hints: [
    'Dr. Lindqvist said what the delivery room needs (the phone at the station replays it).',
    'The lamp on, the incubator on, and the newborn tray on the instrument stand.',
    'Switch on the big lamp and the incubator, set the tray on the stand, then press READY on the intercom inside the door.',
  ] },
];
