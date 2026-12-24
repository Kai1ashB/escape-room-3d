// The Sealed Move (map 27): the places, the shuffling and the sums. Pure data and logic, shared by the host's
// rules (rules.js), the 3D world and the tests. The positions themselves come from positions.js, the words from words.js.
//
// The hotel: x grows to the east, z to the south. White's half is the south one (z > 0), and Black's is its mirror image.
import { attacked, inCheck, isLight, isStalemate, legal, name, other, pack, play, sq, unpack, unpackMove, packMove, guards } from './chess.js';
import { write } from './notation.js';
import { ENDS, MATES, HELPS, GLASS, CROSS } from './positions.js';
import { HIDES, HINTS, POSTCARDS } from './words.js';

export const COLORS = ['w', 'b'];
export const COLOR_NAME = { w: 'White', b: 'Black' };
export const sideOf = (c) => (c === 'w' ? 1 : -1); // which way along z that color's own half is

// ---------- The place ----------
export const SQUARE = 1.6;
export const HALF = 6.4; // the floor board reaches from -HALF to HALF both ways
export const HALL = { x0: -12.4, x1: 9.4, z: 10.6, h: 8.2, rail: -6.4, gate: 0.9 };
export const LEDGE = { x0: 6.55, z: 2.8 }; // the walkable bit in front of the wall board
export const SALON = { x0: -5, x1: 9.4, z0: 10.9, z1: 18.9, h: 4.2, door: [-0.05, 1.65] };
export const PASSAGE = { x0: -16.4, x1: -5.3, z0: 10.9, z1: 14.4, h: 3.2, door: [11.6, 13.2] };
export const CABIN = { x0: -16.4, x1: -12.7, z: 10.9, h: 3.2 }; // the glass passage, with the pane at z = 0
export const PLAY = { x0: 9.7, x1: 16.6, z: 4.5, h: 2.75 };
export const WALL = { x: 9.34, size: 0.7, y0: 0.12 }; // the wall board: 8 squares of 0.7, the door is d1 to e3
export const squareAt = (s, y = 0) => [-HALF + SQUARE * ((s & 7) + 0.5), y, HALF - SQUARE * ((s >> 3) + 0.5)];
export const squareOf = (x, z) => { const f = Math.floor((x + HALF) / SQUARE), r = Math.floor((HALF - z) / SQUARE); return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : f + r * 8; };
export const wallAt = (s) => [WALL.x, WALL.y0 + WALL.size * ((s >> 3) + 0.5), WALL.size * ((s & 7) - 3.5)]; // a to the north, as you look at it

const M = (c, [x, y, z]) => [x, y, z * sideOf(c)];
export const SPAWN = (c) => M(c, [0.8, 0, 9.0]);
export const STAND = (c) => M(c, [7.7, 0, 8.7]); // where you move the pieces on the wall board
export const PLUNGER = (c) => M(c, [-5.3, 0, 8.7]); // your half of the clock, and your bell
export const NOTICE_AT = (c) => M(c, [-2.6, 0, 10.2]);
export const LECTERN = (c) => M(c, [-3.4, 0, 12.2]); // the score sheet
export const TABLE = (c) => M(c, [5.2, 0, 15.2]); // the blind board
export const SAMPLER_AT = (c) => M(c, [4.6, 1.75, 11.02]);
export const PANE = { x: -14.55, y0: 0.42, cell: 0.42, n: 6 };
export const cellAt = (i) => [PANE.x + PANE.cell * ((i % 6) - 2.5), PANE.y0 + PANE.cell * (Math.floor(i / 6) + 0.5), 0];
export const RACK = (c, i) => M(c, [-12.92, 1.24, 1.0 + i * 0.5]); // where your three pieces for the glass hang
export const RING = (c) => M(c, [-12.98, 1.15, 0.14]);
export const HIDE_AT = { // on White's side; Black's is the mirror image
  teapot: [8.55, 0.98, 13.0], globe: [-4.1, 1.0, 17.9], violin: [1.2, 0.62, 18.1], vase: [8.6, 1.08, 17.6],
  hatbox: [-7.0, 1.02, 11.35], boots: [-9.0, 0.2, 11.3], suitcase: [-11.2, 0.35, 11.4], basket: [-15.7, 0.3, 13.7],
};
export const hideAt = (c, id) => M(c, HIDE_AT[id]);
export const LOCK = [9.3, 1.15, -0.45]; // the keyhole, in the wall board
export const TIN_AT = [13.0, 0.5, 0.35];
export const PEGS = 10;
export const pegAt = (i) => [10.75 + i * 0.52, 1.52, -4.34];
export const CARD_BELL = [16.1, 1.35, -4.2];
export const shelfAt = (k) => [10.9 + (k % 5) * 0.62 + (k > 4 ? 0.12 : 0), k > 4 ? 0.62 : 1.02, 4.12]; // cream on top, brown below
export const PHOTO_AT = [16.5, 1.5, -1.6];
export const PIM_AT = [8.75, 1.32, 3.75];
export const PARK = [...[4.35, 5.6].flatMap((z) => [7.35, 8.6].flatMap((x) => [[x, 0, -z], [x, 0, z]]))]; // pieces that aren't on the board
export const NOTES = {
  'notice-w': { at: NOTICE_AT('w') }, 'notice-b': { at: NOTICE_AT('b') }, 'split-w': { at: M('w', [1.9, 1.6, 11]) }, 'split-b': { at: M('b', [1.9, 1.6, 11]) },
  'program-w': { at: M('w', [2.6, 0.5, 16.6]) }, 'program-b': { at: M('b', [2.6, 0.5, 16.6]) }, own: { at: M('w', [6.9, 0.8, 15.2]) }, his: { at: M('b', [6.9, 0.8, 15.2]) },
  envelope: { at: [-12.95, 1.72, 0] }, chart: { at: [9.8, 1.2, 1.0] }, tin: { at: TIN_AT }, photo: { at: PHOTO_AT },
};

// ---------- Shuffling ----------
const pick = (rand, a) => a[Math.floor(rand() * a.length) % a.length];
const shuffle = (rand, a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// The same position in a mirror (a becomes h), or seen from the other side (White becomes Black)
const mirrorSq = (s) => (s & 56) + 7 - (s & 7), flipSq = (s) => (7 - (s >> 3)) * 8 + (s & 7);
const each = (text, f) => text.split(' ').map((w) => f(w)).join(' ');
const mirrorAt = (text) => each(text, (w) => w.slice(0, 2) + name(mirrorSq(sq(w.slice(2))))), mirrorMoves = (text) => each(text, (w) => packMove(unpackMove(w).map(mirrorSq)));
const flipAt = (text) => each(text, (w) => other(w[0]) + w[1] + name(flipSq(sq(w.slice(2))))), flipMoves = (text) => each(text, (w) => packMove(unpackMove(w).map(flipSq)));

const HOPS = Array.from({ length: 64 }, (_, s) => { const b = Array(64).fill(''); b[s] = 'wN'; return guards(b, s); });
// A walk by knight's jumps on which every letter has exactly one jump to a new one
export function stitch(rand, text) {
  for (let t = 0; t < 4000; t++) {
    const path = [Math.floor(rand() * 64)], taken = new Set(path);
    while (path.length < text.length) {
      const at = path.at(-1), next = HOPS[at].filter((s) => !taken.has(s) && HOPS[s].every((q) => q === at || !taken.has(q)));
      if (!next.length) break;
      const s = pick(rand, next); path.push(s); taken.add(s);
    }
    if (path.length === text.length) return path;
  }
  return null;
}

export const FLAG = { turn: 12000, hits: 6, wide: 26 }; // once round in 12 s; the red is 26 degrees to either side of its middle
const pool = (atText, ids = []) => { // gives every piece a number, and uses the numbers there are
  const at = Array(ids.length).fill(null);
  for (const w of atText.split(' ')) { let i = ids.findIndex((p, k) => p === w.slice(0, 2) && at[k] === null); if (i < 0) { ids.push(w.slice(0, 2)); i = ids.length - 1; } at[i] = sq(w.slice(2)); }
  return at;
};

export function shuffleGame(rand = Math.random) {
  const mir = () => rand() < 0.5;
  const E = pick(rand, ENDS), m1 = mir(), A = (t) => (m1 ? mirrorAt(t) : t), B = (t) => (m1 ? mirrorMoves(t) : t);
  const sheet = pick(rand, E.sheets), cards = pick(rand, E.cards);
  const [i, j] = shuffle(rand, MATES.map((_, k) => k)), h = pick(rand, HELPS), m2 = mir(), m3 = mir(), m4 = mir();
  const mate = (e, m, black) => { let at = e[0], best = e[1]; if (m) { at = mirrorAt(at); best = mirrorMoves(best); } if (black) { at = flipAt(at); best = flipMoves(best); } return { at, best }; };
  const g = pick(rand, GLASS);
  const c0 = pick(rand, CROSS), m5 = mir(), f5 = mir(); let cross = { at: c0[0], best: c0[1], first: 'w' };
  if (m5) cross = { ...cross, at: mirrorAt(cross.at), best: mirrorMoves(cross.best) };
  if (f5) cross = { at: flipAt(cross.at), best: flipMoves(cross.best), first: 'b' };
  const hide = { side: pick(rand, COLORS), item: Math.floor(rand() * HIDES.length) % HIDES.length };
  const text = `KEYISIN${COLOR_NAME[hide.side].toUpperCase()}S${HIDES[hide.item].word}`;
  const men = [], crossAt = pool(cross.at, men), endAt = pool(A(E.at), men);
  while (crossAt.length < men.length) crossAt.push(null);
  return {
    end: { at: A(E.at), best: B(E.best) },
    sheet: { start: A(sheet.start), moves: B(sheet.moves), smudged: sheet.smudged },
    cards: { start: A(cards.start), moves: B(cards.moves), deal: [...shuffle(rand, [1, 3, 5, 7, 9]), ...shuffle(rand, [0, 2, 4, 6, 8])] },
    mates: [mate(MATES[i], m2, false), mate(MATES[j], m3, true), mate(h, m4, false)],
    glass: g, cross, men, crossAt, endAt,
    hide, stitch: { text, path: stitch(rand, text) },
    marks: Array.from({ length: FLAG.hits }, () => Math.round(130 + rand() * 170)),
  };
}

// ---------- Sums ----------
// A list of pieces with numbers, played move by move: where is everybody now?
export function track(atText, moves) {
  const men = []; const at = pool(atText, men);
  for (const m of moves) { const [from, to] = Array.isArray(m) ? m : unpackMove(m), i = at.indexOf(from), hit = at.indexOf(to); if (hit >= 0) at[hit] = null; at[i] = to; }
  return { men, at };
}
export const boardOf = (men, at) => { const b = Array(64).fill(''); at.forEach((s, i) => { if (s !== null && s !== undefined) b[s] = men[i]; }); return b; };
// The two score sheets, line by line, as they were written
export function sheetLines(g) {
  let b = unpack(g.sheet.start);
  return g.sheet.moves.split(' ').map((t, i) => { const m = unpackMove(t), next = play(b, m), color = i % 2 ? 'w' : 'b', text = write(b, m, inCheck(next, other(color))); b = next; return { i, color, text, smudged: g.sheet.smudged.includes(i) }; });
}
// The glass: six squares each way, a to f and 1 to 6
export const GLASS_MEN = (g) => ['w', 'b'].flatMap((c) => [...g.glass.set].map((k) => c + k));
export const glassSq = (t) => 'abcdef'.indexOf(t[0]) + (Number(t[1]) - 1) * 6;
export const glassName = (i) => 'abcdef'[i % 6] + (Math.floor(i / 6) + 1);
export function glassCounts(board) { const n = { w: Array(36).fill(0), b: Array(36).fill(0) }; for (let i = 0; i < 36; i++) if (board[i]) for (const t of guards(board, i, 6)) n[board[i][0]][t]++; return n; }
export const glassSolution = (g) => { const b = Array(36).fill(''); for (const w of g.glass.at.split(' ')) b[glassSq(w.slice(2))] = w.slice(0, 2); return b; };
export const glassClues = (g) => g.glass.clues.split(' ').map(glassSq);

// The floor: is somebody of this color, standing here, on a square the other color guards? A corner is let go,
// so you can step diagonally from one free square to the next
export function caught(board, color, x, z) {
  const s = squareOf(x, z); if (s < 0 || board[s]) return null;
  const [cx, , cz] = squareAt(s); if (Math.abs(x - cx) > 0.42 && Math.abs(z - cz) > 0.42) return null;
  return attacked(board, s, other(color)) ? s : null;
}
// Whether a walker of this color can get across, and which squares they can reach from their own side
export function walkable(board, color, from = null) {
  const free = (s) => !board[s] && !attacked(board, s, other(color)), rows = color === 'w' ? [0, 7] : [7, 0], seen = new Set(from ?? []), todo = [...seen];
  if (!from) for (let f = 0; f < 8; f++) { const s = rows[0] * 8 + f; if (free(s)) { seen.add(s); todo.push(s); } }
  while (todo.length) { const s = todo.pop(), x = s & 7, y = s >> 3; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const u = x + a, v = y + b, q = u + v * 8; if ((a || b) && u >= 0 && v >= 0 && u < 8 && v < 8 && !seen.has(q) && free(q)) { seen.add(q); todo.push(q); } } }
  return { squares: seen, across: [...seen].some((s) => s >> 3 === rows[1]) };
}
export const nobodyLoses = (board, next) => isStalemate(board, next);
export const angleOf = (flag, now) => (((now - flag.at) / FLAG.turn) * 360) % 360;
export const missBy = (angle, mark) => Math.abs(((angle - mark + 540) % 360) - 180);

// ---------- Hints that know the game ----------
const spoken = (b, [from, to]) => `${b[from][0] === 'w' ? 'the white' : 'the black'} ${{ K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' }[b[from][1]]} from ${name(from)} to ${name(to)}`;
export function hintText(p, id, level) {
  const g = p.game, h = HINTS.find((q) => q.id === id), line = h?.lines[level - 1]; if (!h) return '';
  if (id === 'draw' && level === 3) { let b = unpack(g.end.at); const out = []; for (const t of g.end.best.split(' ').slice(0, 4)) { const m = unpackMove(t); out.push(spoken(b, m)); b = play(b, m); } return `Pim whispers. First ${out[0]}, then ${out[1]}, then ${out[2]}, then ${out[3]}. The last two you can find yourselves.`; }
  if (id === 'blind' && level === 3 && p.blind.round < 2) { const q = g.mates[p.blind.round], m = unpackMove(q.best), b = unpack(q.at); return `This time the one to move is ${p.blind.round ? 'Black' : 'White'}, and the piece to look at is the ${{ K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' }[b[m[0]][1]]} on ${name(m[0])}.`; }
  if (id === 'cross' && level === 3 && !p.across.w && !p.across.b) { const q = unpackMove(g.cross.best.split(' ')[0]); if (p.floor.moves === 0) return `${line} One way begins with ${spoken(boardOf(g.men, p.floor.at), q)}.`; }
  return line;
}
export { POSTCARDS, HIDES, HINTS, unpack, unpackMove, pack, legal, isLight };
