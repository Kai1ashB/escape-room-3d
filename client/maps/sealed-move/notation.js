// The two ways to write a move down. The Union: letters and numbers, the same for everybody. The League: every
// square is named after the piece that began the game on that file, and counted from your own side of the board.
import { FILES, name } from './chess.js';

const HOME = ['QR', 'QN', 'QB', 'Q', 'K', 'KB', 'KN', 'KR'];
export const PIECE_NAMES = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
export const league = (s, color) => HOME[s & 7] + (color === 'w' ? (s >> 3) + 1 : 8 - (s >> 3));
// board: before the move. check: does it say check?
export const writeLeague = (board, [from, to], check) => `${board[from][1]}${board[to] ? `×${board[to][1]}` : `-${league(to, board[from][0])}`}${check ? ' ch' : ''}`;
export const writeUnion = (board, [from, to], check) => `${board[from][1] === 'P' ? (board[to] ? FILES[from & 7] : '') : board[from][1]}${board[to] ? '×' : ''}${name(to)}${check ? '+' : ''}`;
// White plays for the League, Black for the Union
export const write = (board, move, check) => (board[move[0]][0] === 'w' ? writeLeague : writeUnion)(board, move, check);
