import { KNIGHT, BISHOP, ROOK, QUEEN, KING, PAWN } from './types.ts';

// Direction offsets for 0x88 board
export const KNIGHT_OFFSETS = [-33, -31, -18, -14, 14, 18, 31, 33];
export const BISHOP_OFFSETS = [-17, -15, 15, 17];
export const ROOK_OFFSETS = [-16, -1, 1, 16];
export const QUEEN_OFFSETS = [-17, -16, -15, -1, 1, 15, 16, 17];
export const KING_OFFSETS = [-17, -16, -15, -1, 1, 15, 16, 17];

// Indexed by piece type
export const PIECE_OFFSETS: Record<number, number[]> = {
  [KNIGHT]: KNIGHT_OFFSETS,
  [BISHOP]: BISHOP_OFFSETS,
  [ROOK]: ROOK_OFFSETS,
  [QUEEN]: QUEEN_OFFSETS,
  [KING]: KING_OFFSETS,
};

// Whether piece is a slider
export const IS_SLIDER: Record<number, boolean> = {
  [PAWN]: false,
  [KNIGHT]: false,
  [BISHOP]: true,
  [ROOK]: true,
  [QUEEN]: true,
  [KING]: false,
};

// Piece values for evaluation (centipawns)
export const PIECE_VALUES: Record<number, number> = {
  [PAWN]: 100,
  [KNIGHT]: 320,
  [BISHOP]: 330,
  [ROOK]: 500,
  [QUEEN]: 900,
  [KING]: 20000,
};

// Piece-square tables (from white's perspective, index 0 = a1)
// Flip for black: table[rank][file] -> table[7-rank][file]

export const PST_PAWN = [
   0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
   5,  5, 10, 25, 25, 10,  5,  5,
   0,  0,  0, 20, 20,  0,  0,  0,
   5, -5,-10,  0,  0,-10, -5,  5,
   5, 10, 10,-20,-20, 10, 10,  5,
   0,  0,  0,  0,  0,  0,  0,  0,
];

export const PST_KNIGHT = [
 -50,-40,-30,-30,-30,-30,-40,-50,
 -40,-20,  0,  0,  0,  0,-20,-40,
 -30,  0, 10, 15, 15, 10,  0,-30,
 -30,  5, 15, 20, 20, 15,  5,-30,
 -30,  0, 15, 20, 20, 15,  0,-30,
 -30,  5, 10, 15, 15, 10,  5,-30,
 -40,-20,  0,  5,  5,  0,-20,-40,
 -50,-40,-30,-30,-30,-30,-40,-50,
];

export const PST_BISHOP = [
 -20,-10,-10,-10,-10,-10,-10,-20,
 -10,  0,  0,  0,  0,  0,  0,-10,
 -10,  0,  5, 10, 10,  5,  0,-10,
 -10,  5,  5, 10, 10,  5,  5,-10,
 -10,  0, 10, 10, 10, 10,  0,-10,
 -10, 10, 10, 10, 10, 10, 10,-10,
 -10,  5,  0,  0,  0,  0,  5,-10,
 -20,-10,-10,-10,-10,-10,-10,-20,
];

export const PST_ROOK = [
   0,  0,  0,  0,  0,  0,  0,  0,
   5, 10, 10, 10, 10, 10, 10,  5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
   0,  0,  0,  5,  5,  0,  0,  0,
];

export const PST_QUEEN = [
 -20,-10,-10, -5, -5,-10,-10,-20,
 -10,  0,  0,  0,  0,  0,  0,-10,
 -10,  0,  5,  5,  5,  5,  0,-10,
  -5,  0,  5,  5,  5,  5,  0, -5,
   0,  0,  5,  5,  5,  5,  0, -5,
 -10,  5,  5,  5,  5,  5,  0,-10,
 -10,  0,  5,  0,  0,  0,  0,-10,
 -20,-10,-10, -5, -5,-10,-10,-20,
];

export const PST_KING_MIDDLEGAME = [
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -20,-30,-30,-40,-40,-30,-30,-20,
 -10,-20,-20,-20,-20,-20,-20,-10,
  20, 20,  0,  0,  0,  0, 20, 20,
  20, 30, 10,  0,  0, 10, 30, 20,
];

export const PIECE_SQUARE_TABLES: Record<number, number[]> = {
  [PAWN]: PST_PAWN,
  [KNIGHT]: PST_KNIGHT,
  [BISHOP]: PST_BISHOP,
  [ROOK]: PST_ROOK,
  [QUEEN]: PST_QUEEN,
  [KING]: PST_KING_MIDDLEGAME,
};

// FEN piece characters
export const PIECE_CHAR = '.PNBRQKxx pnbrqk';
//                         0123456789...

export const FEN_PIECE_MAP: Record<string, number> = {
  'P': 1, 'N': 2, 'B': 3, 'R': 4, 'Q': 5, 'K': 6,
  'p': 9, 'n': 10, 'b': 11, 'r': 12, 'q': 13, 'k': 14,
};

export const PIECE_TO_FEN: Record<number, string> = {
  1: 'P', 2: 'N', 3: 'B', 4: 'R', 5: 'Q', 6: 'K',
  9: 'p', 10: 'n', 11: 'b', 12: 'r', 13: 'q', 14: 'k',
};

export const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// Zobrist hashing - deterministic pseudo-random numbers
// Using a simple PRNG seeded with a constant for reproducibility
function generateZobristNumbers(): {
  pieces: number[][]; // [piece][square64]
  castling: number[]; // [4 bits = 16 entries]
  enPassant: number[]; // [8 files]
  side: number;
} {
  let seed = 1070372;
  function next(): number {
    seed ^= seed << 13;
    seed ^= seed >> 17;
    seed ^= seed << 5;
    return seed >>> 0;
  }

  const pieces: number[][] = [];
  for (let p = 0; p < 15; p++) {
    pieces[p] = [];
    for (let sq = 0; sq < 64; sq++) {
      pieces[p]![sq] = next();
    }
  }

  const castling: number[] = [];
  for (let i = 0; i < 16; i++) {
    castling[i] = next();
  }

  const enPassant: number[] = [];
  for (let i = 0; i < 8; i++) {
    enPassant[i] = next();
  }

  const side = next();

  return { pieces, castling, enPassant, side };
}

export const ZOBRIST = generateZobristNumbers();

// Convert 0x88 square to 0-63 index for Zobrist/PST lookup
export function squareTo64(sq: number): number {
  return ((sq >> 4) << 3) | (sq & 7);
}

// Castling rook squares
export const CASTLING_ROOK_FROM: Record<number, number> = {
  // flag value -> rook origin square (0x88)
  // White kingside: h1 = 0x07, White queenside: a1 = 0x00
  // Black kingside: h8 = 0x77, Black queenside: a8 = 0x70
};

// Starting position castling config
export const CASTLE_CONFIG = {
  whiteKingSide:  { kingFrom: 0x04, kingTo: 0x06, rookFrom: 0x07, rookTo: 0x05 },
  whiteQueenSide: { kingFrom: 0x04, kingTo: 0x02, rookFrom: 0x00, rookTo: 0x03 },
  blackKingSide:  { kingFrom: 0x74, kingTo: 0x76, rookFrom: 0x77, rookTo: 0x75 },
  blackQueenSide: { kingFrom: 0x74, kingTo: 0x72, rookFrom: 0x70, rookTo: 0x73 },
};

// Squares that must be empty for castling
export const CASTLE_EMPTY = {
  whiteKingSide:  [0x05, 0x06],
  whiteQueenSide: [0x01, 0x02, 0x03],
  blackKingSide:  [0x75, 0x76],
  blackQueenSide: [0x71, 0x72, 0x73],
};

// Squares that must not be attacked for castling (king path including start)
export const CASTLE_SAFE = {
  whiteKingSide:  [0x04, 0x05, 0x06],
  whiteQueenSide: [0x02, 0x03, 0x04],
  blackKingSide:  [0x74, 0x75, 0x76],
  blackQueenSide: [0x72, 0x73, 0x74],
};
