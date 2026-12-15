// Drawn In (map 3): the words, numbers and answers, shared by the host's rules and the 3D client.
// The design is in design/maps/03-drawn-in.md. Pure data and tiny helpers: no DOM, no Three.js.

// ---------- The house, on a 1 m grid ----------
// The house is x -5..5 (west → east), z -5..5 (north → south). Columns A..J run west to east,
// rows 1..10 north to south, one per meter, like the grid on an architect's drawing.
export const GRID_COLS = 'ABCDEFGHIJ';
export const GRID_ROWS = 10;
export function cellAt(x, z) {
  const c = Math.floor(x + 5), r = Math.floor(z + 5);
  if (c < 0 || c >= GRID_COLS.length || r < 0 || r >= GRID_ROWS) return null;
  return `${GRID_COLS[c]}${r + 1}`;
}
export function cellCenter(cell) {
  const c = GRID_COLS.indexOf(cell[0]), r = Number(cell.slice(1)) - 1;
  return [c - 5 + 0.5, r - 5 + 0.5];
}
// Rooms: the Studio (north-west), the Workshop (north-east), the Hall (the south half)
export function roomAt(x, z) {
  if (x < -5 || x > 5 || z < -5 || z > 5) return null;
  if (z >= 0) return 'hall';
  return x < 0 ? 'studio' : 'workshop';
}

// Puzzle 4 · Grid Reference: only ink counts
export const KEY_CELL = 'C8';
export const PENCIL_CELLS = Object.freeze(['H7', 'E9']);

// ---------- Puzzle 3 · Measure Twice ----------
export const MODEL_SCALE = 20; // the Workshop's model is 1:20
export const PLAN_SCALE = 50; // the Studio's plan is 1:50
export const DOOR_A = 800; // the Studio's door to the Hall, in mm
export const DOOR_B = 900; // the Workshop's door to the Hall
export const FRONT_DOOR = 1200;
export const GALLERY_HEIGHT = 2700;
// What you can measure: full size in mm, and whether each drawing shows it
export const FEATURES = Object.freeze([
  { id: 'door-a', name: 'Door A (Studio → Hall), width', mm: DOOR_A, model: true, plan: false, planNote: 'under the ink blot' },
  { id: 'door-b', name: 'Door B (Workshop → Hall), width', mm: DOOR_B, model: false, plan: true, modelNote: 'snapped off the model' },
  { id: 'front-door', name: 'Front door, width', mm: FRONT_DOOR, model: true, plan: true },
  { id: 'hall', name: 'Hall, west wall to east wall', mm: 10000, model: true, plan: true },
  { id: 'studio', name: 'Studio, north wall to the Hall', mm: 5000, model: true, plan: true },
  { id: 'gallery', name: 'Gallery floor, height above the Hall', mm: GALLERY_HEIGHT, model: true, plan: false, planNote: 'a plan only shows widths' },
]);
// What the tool reads on the drawing, in mm (and the drawing's scale)
export const onModel = (f) => f.mm / MODEL_SCALE;
export const onPlan = (f) => f.mm / PLAN_SCALE;

// ---------- Puzzles 5 and 6 · Tracing Overlay and Gear Train ----------
export const GEAR_RACK = Object.freeze([20, 30, 40, 50, 60, 80]); // stamped diameters (Ø)
export const PEG_RADII = Object.freeze([15, 30, 20, 40]); // what the overlay drawing says (R)
export const GEAR_ANSWER = Object.freeze(PEG_RADII.map((r) => r * 2)); // Ø30, Ø60, Ø40, Ø80

// ---------- Puzzle 7 · Rise and Run ----------
export const RISER = 180;
export const RISERS = GALLERY_HEIGHT / RISER; // 15
export const STAIR_RUN = 0.25; // meters per step

// ---------- Puzzle 9 · Approved ----------
export const DATE = '210951'; // 21 · 09 · 51, revealed by the lantern
export const DATE_TEXT = '21 · 09 · 51';
export const HOLD_SECONDS = 2;

// The clock: 5:00 AM when the second player arrives; the archive van comes at six (it stops at 5:59)
export const CLOCK_START = 5 * 60;
export const CLOCK_MINUTES = 59;
export function clockText(elapsedMs) {
  const mins = Math.min(CLOCK_MINUTES, Math.floor(Math.max(0, elapsedMs) / 60000));
  const total = CLOCK_START + mins;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')} AM`;
}

// ---------- Things you can carry ----------
// home: where it starts (or appears, once found) and where Q or leaving puts it back
export const ITEMS = Object.freeze({
  calipers: { name: 'calipers', home: 'drafting-table', note: 'Steel calipers, engraved WORKSHOP. For measuring solid things, like a model.' },
  'scale-rule': { name: 'scale rule', home: 'workbench', note: 'A three-sided scale rule, engraved STUDIO. For measuring lines on paper.' },
  'brass-key': { name: 'brass key', home: 'floor-c8', note: 'A little brass key with a paper tag: PLAN CHEST.' },
  'sheet-1': { name: 'tracing sheet 1', home: 'plan-chest', note: 'Tracing paper: four circles on four pegs, P1 to P4. No sizes.' },
  'sheet-2': { name: 'tracing sheet 2', home: 'pinboard', note: 'Tracing paper: four dimension labels (R15, R20, R30 and R40), all jumbled up, with arrows pointing at nothing.' },
  lens: { name: 'lantern lens', home: 'clock-cabinet', note: 'A heavy glass lens, ribbed like a lighthouse lamp. It is drawn, but it is warm.' },
});
export const itemName = (id) => ITEMS[id]?.name ?? id;
// Items that start hidden (null) until a puzzle reveals them
export const HIDDEN_ITEMS = Object.freeze(['brass-key', 'sheet-1', 'lens']);

// ---------- Words in the house ----------
export const STORY = {
  note: [
    'Pinned to the Studio wall, in Wren\'s soft pencil, then gone over in ink:',
    '“A drawing isn\'t finished until it\'s measured, and a house isn\'t finished until somebody can walk out of its front door.”',
    '“Finish mine. Only ink is final; pencil is just a thought. Everything you need is on the paper.”',
    '“Every drawing says its scale. Every number my house asks for is full size, in millimeters. · W.H.”',
  ],
  ticket: [
    'JOB TICKET · SHEET 03 · THE LANTERN HOUSE',
    'TO DO:',
    '☐ Dimension Door A (Studio)',
    '☐ Dimension Door B (Workshop)',
    '☐ The stair: how many risers?',
    '☐ The gears for the lantern clockwork',
    '☐ The lantern',
    '☐ Date the title block',
    '☐ The front door (needs two hands)',
    'Tools: calipers for solid things, a scale rule for paper. Borrow the other room\'s through the drawer.',
  ],
  hallNote: [
    'A margin note pinned in the Hall:',
    '“I hid the plan chest key under a loose board, and I marked the board on the plan. In ink, of course.”',
    '“Stand on the right square and look down. The bubbles on the walls tell you where you are.”',
  ],
};

export const NOTES = {
  rules: { title: 'Wren\'s Rules (pinned in the Workshop)', text: '1. Measure twice, ink once.\n2. Every riser in my houses is 180. Not 175, not 185. Knees matter.\n3. Gears are stamped with their diameter. Drawings are not always so kind.\n4. A door needs two hands: one to hold the square, one to hold the pen.' },
  elevation: { title: 'Elevation · Hall, looking east', text: 'A side view of the Hall. A dimension line runs from the Hall floor up to the gallery floor: 2 700.\n\nThe stair is drawn dashed, with a note: RISERS = ?' },
  drawer: { title: 'Pass-through drawer', text: 'Like a bank teller\'s drawer: put one thing in and it slides out on the other side.' },
};

// ---------- Hints: the pencil pots ("ask the margin") ----------
export const HINT_PUZZLES = Object.freeze([
  { id: 'swap', name: 'SWAP TOOLS', hints: [
    'Each room has a tool that belongs to the other room. Read what\'s engraved on it.',
    'The calipers (Studio) are for the Workshop\'s model; the scale rule (Workshop) is for the Studio\'s plan.',
    'Put each tool in the pass-through drawer in the wall between the rooms. It slides out on the other side.',
  ] },
  { id: 'measure', name: 'MEASURE TWICE', hints: [
    'Each door needs its width in millimeters. Your own drawing can\'t show your own door.',
    'The Workshop measures Door A on the 1:20 model with the calipers; the Studio measures Door B on the 1:50 plan with the scale rule. Then multiply by the scale and swap numbers.',
    'Door A (Studio) is 40 × 20 = 800. Door B (Workshop) is 18 × 50 = 900.',
  ] },
  { id: 'grid', name: 'GRID REFERENCE', hints: [
    'The Hall\'s margin note says the key is marked on the plan, in ink.',
    'The plan on the Studio\'s drafting table shows three crosses in the Hall; two are faint pencil. The bubbles on the Hall walls name the columns and rows.',
    'Stand on C8 (third column from the west, third row from the Hall\'s north wall), look down and press E.',
  ] },
  { id: 'overlay', name: 'TRACING OVERLAY', hints: [
    'The gear wall\'s crank is only a dashed outline: nothing works in this house until it\'s drawn. The brass key opens something flat with drawers.',
    'The plan chest in the Studio holds tracing sheet 1; tracing sheet 2 is pinned in the Workshop. One sheet on its own is no use.',
    'Put both sheets on the light table in the middle of the Hall and look at it.',
  ] },
  { id: 'gears', name: 'GEAR TRAIN', hints: [
    'The light table drawing says what goes on each peg. Read Wren\'s Rules too.',
    'R is a radius; the gears are stamped with their diameter (Ø). A diameter is twice the radius.',
    'P1 Ø30, P2 Ø60, P3 Ø40, P4 Ø80. Then turn the crank.',
  ] },
  { id: 'stair', name: 'RISE AND RUN', hints: [
    'The stair wants a number of risers. How high does it have to climb, and how high is each step?',
    'The elevation drawing on the Hall\'s west wall gives the height; Wren\'s Rules in the Workshop gives one riser.',
    '2700 ÷ 180 = 15.',
  ] },
  { id: 'lantern', name: 'THE LANTERN', hints: [
    'The clockwork is running. Something opened in the Workshop when it started.',
    'The lens is in the clock cabinet. The lantern is up on the gallery.',
    'Carry the lens up the stair and put it in the lantern. Then watch where the beam goes.',
  ] },
  { id: 'title', name: 'TITLE BLOCK', hints: [
    'The title block on the drafting table wants a date. Something in the Hall shows one now.',
    'Watch the lantern\'s beam cross the elevation drawing on the Hall\'s west wall.',
    'The date is 21 · 09 · 51: type 210951.',
  ] },
  { id: 'door', name: 'THE FRONT DOOR', hints: [
    'Wren\'s Rules: a door needs two hands.',
    'One person at each side of the dashed front door. Both hold E at the same time.',
    'Hold E on both jambs together for two seconds: one holds the T-square, the other the pen.',
  ] },
]);
export const hintPuzzle = (id) => HINT_PUZZLES.find((h) => h.id === id) ?? null;
