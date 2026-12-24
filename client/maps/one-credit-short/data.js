// One Credit Short (map 28): what's different every game, and the sums behind the puzzles. Pure logic, no DOM or Three.js,
// so test/one-credit-short.test.js can prove every one of them. The places are in school.js, the words in words.js.
import { CLASSES, walkMinutes, BELL } from './school.js';
import { STARTS } from './car.js';

export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const shuffled = (r, a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ----- The film: fifty records on one sheet -----
export const FILM = { cols: 10, rows: 5 };
export const frameName = ([c, r]) => `${String.fromCharCode(65 + c)}-${r + 1}`;

// ----- What only Leon knows -----
export const CAPS = ['6 7/8', '7', '7 1/8', '7 1/4', '7 3/8', '7 1/2'];
export const FLAVORS = ['chocolate', 'cinnamon', 'honey', 'banana', 'cashew', 'pistachio', 'cola', 'bacon'];
export const NAMES = ['Napoleon', 'Leonard', 'Leonidas', 'Pantaleon', 'Timoleon', 'Leonello'];
export const YEARS = [1969, 1970, 1971, 1972, 1973, 1974];

// ----- The padlock: right, left, right -----
export const TICKS = 40;

// ----- The schedule: seven classes, seven periods -----
// offer[c]: the periods class c was taught in, 1 to 7; an order is the class taken in each period
export const PERMS = (() => { const out = []; const go = (a, left) => { if (!left.length) out.push(a); left.forEach((x, i) => go([...a, x], left.filter((_, j) => j !== i))); }; go([], [0, 1, 2, 3, 4, 5, 6]); return out; })();
const table = (courts) => CLASSES.map((a) => CLASSES.map((b) => walkMinutes(a, b, courts)));
export const BY_HALLS = table(false), ACROSS = table(true); // minutes on foot between any two classes
export const makesIt = (order, minutes) => order.every((c, i) => !i || minutes[order[i - 1]][c] <= BELL);
const REACHABLE = PERMS.filter((o) => makesIt(o, ACROSS));
export const fits = (order, offer) => order.every((c, i) => offer[c].includes(i + 1));
export const schedules = (offer, courts) => (courts ? REACHABLE : REACHABLE.filter((o) => makesIt(o, BY_HALLS))).filter((o) => fits(o, offer));
function schedule(r) {
  const across = REACHABLE.filter((o) => !makesIt(o, BY_HALLS));
  for (;;) {
    const order = pick(r, across);
    const offer = CLASSES.map((_, c) => { const s = new Set([order.indexOf(c) + 1]), n = r() < 0.55 ? 3 : 2; while (s.size < n) s.add(1 + Math.floor(r() * 7)); return [...s].sort((a, b) => a - b); });
    if (schedules(offer, true).length !== 1) continue; // exactly one way, and it goes across the courts
    const nearly = PERMS.filter((o) => fits(o, offer)).length; // how many there are before you look at the walks
    if (nearly >= 5 && nearly <= 12) return { order, offer };
  }
}

// ----- The Math Club's lockers: pushing k swings every multiple of k -----
export const swing = (row, k) => row.map((on, i) => ((i + 1) % k === 0 ? !on : on)); // k from 1 to 12
export function pushesFor(target) { // which ones to push, starting from all shut: there's always exactly one way
  const out = []; let row = target.map(() => false);
  for (let k = 1; k <= target.length; k++) if (row[k - 1] !== target[k - 1]) { row = swing(row, k); out.push(k); }
  return out;
}
function photo(r) {
  for (;;) { const t = Array.from({ length: 12 }, () => r() < 0.45), n = t.filter(Boolean).length, p = pushesFor(t).length; if (n >= 4 && n <= 7 && p >= 4 && p <= 7) return t; }
}

// ----- The cake: [size, frosting up] from the bottom; 5 is the largest -----
export const LAYERS = 5;
export const CAKE_DONE = Array.from({ length: LAYERS }, (_, i) => [LAYERS - i, 1]);
export const turnOver = (cake, i) => [...cake.slice(0, i), ...cake.slice(i).reverse().map(([s, up]) => [s, up ? 0 : 1])]; // the spatula goes in under layer i
export const cakeKey = (cake) => cake.map(([s, up]) => (up ? s : -s)).join(',');
export const CAKES = (() => { // how many turns every heap is from done
  const seen = new Map([[cakeKey(CAKE_DONE), 0]]); let row = [CAKE_DONE];
  for (let d = 1; row.length; d++) { const next = []; for (const c of row) for (let i = 0; i < LAYERS; i++) { const n = turnOver(c, i), k = cakeKey(n); if (!seen.has(k)) { seen.set(k, d); next.push(n); } } row = next; }
  return seen;
})();
const messyCake = (r) => { const [k] = pick(r, [...CAKES].filter(([, d]) => d === 7 || d === 8)); return k.split(',').map((s) => [Math.abs(+s), +s > 0 ? 1 : 0]); };

// ----- The wall of elements -----
export const ELEMENTS = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba '
  + 'La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ');
// Where an element sits on the wall: column 0 to 17, row 0 to 8 (7 and 8 are the two rows underneath)
export function cellOf(n) { // n: its number, from 1
  if (n === 1) return [0, 0]; if (n === 2) return [17, 0];
  if (n <= 10) return [n <= 4 ? n - 3 : n + 7, 1]; if (n <= 18) return [n <= 12 ? n - 11 : n - 1, 2];
  if (n <= 36) return [n - 19, 3]; if (n <= 54) return [n - 37, 4];
  if (n >= 57 && n <= 71) return [n - 57 + 2, 7]; if (n >= 89 && n <= 103) return [n - 89 + 2, 8];
  return n <= 86 ? [n <= 56 ? n - 55 : n - 69, 5] : [n <= 88 ? n - 87 : n - 101, 6];
}
export const spellings = (word) => { const w = word.toLowerCase(), out = []; const go = (i, a) => { if (i === w.length) return out.push(a); for (const e of ELEMENTS) if (w.startsWith(e.toLowerCase(), i)) go(i + e.length, [...a, e]); }; go(0, []); return out; };
export const said = (parts) => parts.join('').toLowerCase();

// ----- The banner -----
export const BANNER = 'TAKE A SEAT LEON', LETTERS = BANNER.replaceAll(' ', '');
// What a stencil says after n quarter turns to the right ('' is nothing anybody could read)
const READS = {
  A: ['A'], K: ['K'], T: ['T'], E: ['E', '', '3'], L: ['L', '', '7'], O: ['O', 'O', 'O', 'O'], N: ['N', 'Z', 'N', 'Z'], S: ['S', '', 'S'],
  3: ['3', '', 'E'], 7: ['7', '', 'L'], 0: ['O', '', 'O'], Z: ['Z', 'N', 'Z', 'N'], 5: ['S', '', ''], M: ['M', '', 'W'], P: ['P', '', 'D'], X: ['X', 'X', 'X', 'X'],
};
export const readsAs = (stencil, turns) => READS[stencil]?.[((turns % 4) + 4) % 4] ?? '';
export const STAND_IN = { E: '3', L: '7', O: '0', N: 'Z', S: '5' };
export const stencilsFor = (missing) => ['A', 'K', 'T', ...Object.keys(STAND_IN).filter((l) => !missing.includes(l)), ...Object.values(STAND_IN), 'M', 'P', 'X'].sort();

// ----- The march, and who reads what -----
// Steps are semitones above the first C; an instrument sounds `down` semitones lower than what's written for it
export const TUNES = [[0, 4, 7, 5, 4, 2, 4, 0], [7, 4, 5, 7, 0, 2, 4, 2], [0, 0, 5, 4, 2, 7, 5, 4], [4, 5, 7, 12, 9, 7, 5, 7], [7, 9, 7, 5, 4, 5, 7, 0], [0, 2, 4, 0, 7, 5, 4, 2]];
export const shapeOf = (tune) => tune.slice(1).map((n, i) => Math.sign(n - tune[i])); // up, down, the same
export const NOTE = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
export const noteName = (n) => NOTE[((n % 12) + 12) % 12];
export const STANDS = [{ id: 'flute', name: 'Flute', down: 0 }, { id: 'trumpet', name: 'Trumpet', down: 2 }, { id: 'horn', name: 'Horn', down: 7 }, { id: 'sax', name: 'Alto sax', down: 9 }];
// A sheet: { tune, key }: written `key` semitones up. What a stand sounds with it, as the first note's name:
export const soundsIn = (sheet, stand) => ((sheet.key - STANDS[stand].down) % 12 + 12) % 12;
export const inTune = (sheets, on, tune) => on.every((s) => s !== null && sheets[s].tune === tune) && on.every((s, i) => soundsIn(sheets[s], i) === soundsIn(sheets[on[0]], 0));
function music(r) {
  for (;;) {
    const tune = Math.floor(r() * TUNES.length), key = Math.floor(r() * 12), others = shuffled(r, TUNES.map((_, i) => i).filter((i) => i !== tune));
    const right = STANDS.map((s) => ({ tune, key: (key + s.down) % 12 })), spare = shuffled(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((k) => !right.some((q) => q.key === k)));
    const sheets = shuffled(r, [...right, { tune, key: spare[0] }, { tune, key: spare[1] }, { tune: others[0], key: right[1].key }, { tune: others[1], key: right[2].key }]);
    const keys = new Set(sheets.filter((s) => s.tune === tune).map((s) => s.key));
    let ways = 0;
    for (let c = 0; c < 12; c++) if (STANDS.every((s) => keys.has((c + s.down) % 12))) ways++;
    if (ways === 1) return { tune, key, sheets };
  }
}

// ----- One game -----
export function shuffleGame(rand = Math.random) {
  const r = rand, cells = shuffled(r, Array.from({ length: 50 }, (_, i) => [i % 10, Math.floor(i / 10)]).filter(([c, w]) => c > 0 && c < 9 && !(c === 1 && w === 0)));
  const frames = { record: cells[0] }, away = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  frames.table = cells.find((c) => away(c, frames.record) >= 3); frames.memo = cells.find((c) => away(c, frames.record) >= 3 && away(c, frames.table) >= 3);
  const comb = [0, 0, 0];
  for (;;) { comb.forEach((_, i) => { comb[i] = Math.floor(r() * TICKS); }); const gap = (a, b) => Math.min((a - b + TICKS) % TICKS, (b - a + TICKS) % TICKS); if (gap(comb[0], comb[1]) >= 5 && gap(comb[1], comb[2]) >= 5 && comb.every((n) => n > 2)) break; }
  const { order, offer } = schedule(r), m = music(r);
  return {
    route: { east: r() < 0.5 ? 1 : -1, west: r() < 0.5 ? 1 : -1 }, frames, comb, order, offer, dropped: Math.floor(r() * 7),
    photo: photo(r), cake: messyCake(r), cap: Math.floor(r() * CAPS.length), flavor: Math.floor(r() * FLAVORS.length), name: Math.floor(r() * NAMES.length),
    missing: shuffled(r, Object.keys(STAND_IN)).slice(0, 3).sort(), tune: m.tune, key: m.key, sheets: m.sheets, car: Math.floor(r() * STARTS.length), seed: Math.floor(r() * 1e9),
  };
}
