// A small, honest chess engine: enough to know what every piece may do, and no more.
// A board is an array of 64: '' or a color and a piece, like 'wK' or 'bN'. Square 0 is a1, 7 is h1, 63 is h8.
// Left out on purpose, because no puzzle ever gets near them: castling, en passant, the pawn's double step.
export const FILES = 'abcdefgh';
export const sq = (name) => FILES.indexOf(name[0]) + (Number(name[1]) - 1) * 8;
export const name = (s) => FILES[s & 7] + ((s >> 3) + 1);
export const other = (c) => (c === 'w' ? 'b' : 'w');
export const isLight = (s) => ((s & 7) + (s >> 3)) % 2 === 1;

const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], LINE = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = [...LINE, ...DIAG];
const HOP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const memo = new Map();
// For every size of board: the hops, and the lines a piece slides along, worked out once
function grid(n) {
  if (memo.has(n)) return memo.get(n);
  const on = (x, y) => x >= 0 && y >= 0 && x < n && y < n, hops = (s, D) => { const x = s % n, y = Math.floor(s / n); return D.filter(([a, b]) => on(x + a, y + b)).map(([a, b]) => x + a + (y + b) * n); };
  const rays = (s, D) => { const x = s % n, y = Math.floor(s / n); return D.map(([a, b]) => { const r = []; for (let k = 1; on(x + a * k, y + b * k); k++) r.push(x + a * k + (y + b * k) * n); return r; }).filter((r) => r.length); };
  const cells = [...Array(n * n).keys()], g = {
    N: cells.map((s) => hops(s, HOP)), K: cells.map((s) => hops(s, ALL)), R: cells.map((s) => rays(s, LINE)), B: cells.map((s) => rays(s, DIAG)), Q: cells.map((s) => rays(s, ALL)),
    wP: cells.map((s) => hops(s, [[1, 1], [-1, 1]])), bP: cells.map((s) => hops(s, [[1, -1], [-1, -1]])), w1: cells.map((s) => hops(s, [[0, 1]])[0] ?? -1), b1: cells.map((s) => hops(s, [[0, -1]])[0] ?? -1),
  };
  memo.set(n, g); return g;
}

// The squares a piece standing on s guards (it guards the first piece in its way, too, whoever's that is)
export function guards(board, s, n = 8) {
  const p = board[s], g = grid(n); if (!p) return [];
  if (p[1] === 'P') return g[p][s];
  if (p[1] === 'N' || p[1] === 'K') return g[p[1]][s];
  const out = []; for (const ray of g[p[1]][s]) for (const t of ray) { out.push(t); if (board[t]) break; }
  return out;
}
export function guardedBy(board, s, color, n = 8) { const out = []; for (let i = 0; i < board.length; i++) if (board[i] && board[i][0] === color && guards(board, i, n).includes(s)) out.push(i); return out; }

const G8 = grid(8);
export function attacked(board, s, by) {
  for (const t of G8.N[s]) if (board[t] === by + 'N') return true;
  for (const t of G8.K[s]) if (board[t] === by + 'K') return true;
  for (const t of G8[other(by) + 'P'][s]) if (board[t] === by + 'P') return true;
  for (const ray of G8.R[s]) for (const t of ray) { const p = board[t]; if (p) { if (p[0] === by && (p[1] === 'R' || p[1] === 'Q')) return true; break; } }
  for (const ray of G8.B[s]) for (const t of ray) { const p = board[t]; if (p) { if (p[0] === by && (p[1] === 'B' || p[1] === 'Q')) return true; break; } }
  return false;
}
export const inCheck = (board, color) => { const k = board.indexOf(color + 'K'); return k >= 0 && attacked(board, k, other(color)); };

// Where the piece on s could go, never mind the king's safety
export function reach(board, s) {
  const p = board[s]; if (!p) return []; const c = p[0];
  if (p[1] === 'P') { const out = G8[p][s].filter((t) => board[t] && board[t][0] !== c), f = G8[c + '1'][s]; if (f >= 0 && !board[f]) out.push(f); return out; }
  return guards(board, s).filter((t) => !board[t] || board[t][0] !== c);
}
export function play(board, [from, to]) { const b = board.slice(); let p = b[from]; if (p[1] === 'P' && (to > 55 || to < 8)) p = p[0] + 'Q'; b[to] = p; b[from] = ''; return b; }
export function legal(board, [from, to], color) { const p = board[from]; if (!p || p[0] !== color || !reach(board, from).includes(to) || board[to]?.[1] === 'K') return false; return !inCheck(play(board, [from, to]), color); }
export function moves(board, color) {
  const out = []; for (let s = 0; s < 64; s++) if (board[s] && board[s][0] === color) for (const t of reach(board, s)) { if (board[t] && board[t][1] === 'K') continue; const m = [s, t]; if (!inCheck(play(board, m), color)) out.push(m); }
  return out;
}
export const stuck = (board, color) => moves(board, color).length === 0;
export const isMate = (board, color) => inCheck(board, color) && stuck(board, color);
export const isStalemate = (board, color) => !inCheck(board, color) && stuck(board, color);

// Boards as short text: 'wKe1 bKe8 wPd4'
export const pack = (board) => board.map((p, s) => (p ? p + name(s) : '')).filter(Boolean).join(' ');
export function unpack(text) { const b = Array(64).fill(''); for (const w of text.split(' ')) if (w) b[sq(w.slice(2))] = w.slice(0, 2); return b; }
export const packMove = ([a, b]) => name(a) + name(b);
export const unpackMove = (m) => [sq(m.slice(0, 2)), sq(m.slice(2, 4))];
