// Piece types (3-bit)
export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

// Colors
export const WHITE = 0;
export const BLACK = 1;

// Piece encoding: [color:1][type:3]
// White pieces: 1-6, Black pieces: 9-14
export const EMPTY = 0;

export const WHITE_PAWN = 1;
export const WHITE_KNIGHT = 2;
export const WHITE_BISHOP = 3;
export const WHITE_ROOK = 4;
export const WHITE_QUEEN = 5;
export const WHITE_KING = 6;

export const BLACK_PAWN = 9;
export const BLACK_KNIGHT = 10;
export const BLACK_BISHOP = 11;
export const BLACK_ROOK = 12;
export const BLACK_QUEEN = 13;
export const BLACK_KING = 14;

export type Color = typeof WHITE | typeof BLACK;
export type PieceType = typeof PAWN | typeof KNIGHT | typeof BISHOP | typeof ROOK | typeof QUEEN | typeof KING;
export type Piece = number; // 0 for empty, 1-6 white, 9-14 black

export function pieceColor(p: Piece): Color {
  return ((p >> 3) & 1) as Color;
}

export function pieceType(p: Piece): PieceType {
  return (p & 7) as PieceType;
}

export function makePiece(color: Color, type: PieceType): Piece {
  return (color << 3) | type;
}

// 0x88 square index (0-127, valid when (sq & 0x88) === 0)
export type Square88 = number;

export function isValidSquare(sq: number): boolean {
  return (sq & 0x88) === 0;
}

export function squareRank(sq: Square88): number {
  return sq >> 4;
}

export function squareFile(sq: Square88): number {
  return sq & 7;
}

export function makeSquare(rank: number, file: number): Square88 {
  return (rank << 4) | file;
}

// Algebraic notation <-> 0x88
export function algebraicToSquare(s: string): Square88 {
  const file = s.charCodeAt(0) - 97; // 'a' = 0
  const rank = s.charCodeAt(1) - 49; // '1' = 0
  return makeSquare(rank, file);
}

export function squareToAlgebraic(sq: Square88): string {
  return String.fromCharCode(97 + squareFile(sq)) + String.fromCharCode(49 + squareRank(sq));
}

// Move flags
export const MOVE_NORMAL = 0;
export const MOVE_CAPTURE = 1;
export const MOVE_DOUBLE_PAWN = 2;
export const MOVE_EN_PASSANT = 3;
export const MOVE_CASTLE_KING = 4;
export const MOVE_CASTLE_QUEEN = 5;
export const MOVE_PROMOTE_KNIGHT = 6;
export const MOVE_PROMOTE_BISHOP = 7;
export const MOVE_PROMOTE_ROOK = 8;
export const MOVE_PROMOTE_QUEEN = 9;
export const MOVE_PROMOTE_CAPTURE_KNIGHT = 10;
export const MOVE_PROMOTE_CAPTURE_BISHOP = 11;
export const MOVE_PROMOTE_CAPTURE_ROOK = 12;
export const MOVE_PROMOTE_CAPTURE_QUEEN = 13;

export type MoveFlag = number;

export interface Move {
  from: Square88;
  to: Square88;
  flag: MoveFlag;
  piece: Piece;
  captured: Piece; // EMPTY if no capture
}

export function isPromotion(flag: MoveFlag): boolean {
  return flag >= MOVE_PROMOTE_KNIGHT;
}

export function isCapture(flag: MoveFlag): boolean {
  return flag === MOVE_CAPTURE || flag === MOVE_EN_PASSANT || flag >= MOVE_PROMOTE_CAPTURE_KNIGHT;
}

export function promotionPieceType(flag: MoveFlag): PieceType {
  if (flag === MOVE_PROMOTE_KNIGHT || flag === MOVE_PROMOTE_CAPTURE_KNIGHT) return KNIGHT;
  if (flag === MOVE_PROMOTE_BISHOP || flag === MOVE_PROMOTE_CAPTURE_BISHOP) return BISHOP;
  if (flag === MOVE_PROMOTE_ROOK || flag === MOVE_PROMOTE_CAPTURE_ROOK) return ROOK;
  return QUEEN;
}

// Castling rights as bitmask
export const CASTLE_WHITE_KING = 1;
export const CASTLE_WHITE_QUEEN = 2;
export const CASTLE_BLACK_KING = 4;
export const CASTLE_BLACK_QUEEN = 8;
export const CASTLE_ALL = 15;

export type CastlingRights = number;

// Board state snapshot for undo
export interface BoardState {
  castling: CastlingRights;
  enPassant: Square88 | -1;
  halfMoveClock: number;
  hash: number;
  captured: Piece;
  move: Move;
}

export interface GameStatus {
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  drawReason?: 'fifty-move' | 'threefold' | 'insufficient' | 'stalemate';
  turn: 'white' | 'black';
  fen: string;
  moveNumber: number;
}

export interface MoveInput {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface AIResult {
  bestMove: Move;
  score: number;
  depth: number;
  nodes: number;
  time: number;
}
