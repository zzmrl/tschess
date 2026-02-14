import { Board } from '../board.ts';
import {
  WHITE, BLACK, EMPTY, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
  pieceType, pieceColor, makeSquare,
} from '../types.ts';
import { PIECE_VALUES, PIECE_SQUARE_TABLES, squareTo64 } from '../constants.ts';

const BISHOP_PAIR_BONUS = 30;

export function evaluate(board: Board): number {
  let score = 0;

  let whiteBishops = 0;
  let blackBishops = 0;

  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const sq = makeSquare(rank, file);
      const piece = board.squares[sq]!;
      if (piece === EMPTY) continue;

      const color = pieceColor(piece);
      const pt = pieceType(piece);
      const value = PIECE_VALUES[pt]!;

      // Material
      const sign = color === WHITE ? 1 : -1;
      score += sign * value;

      // Piece-square table bonus
      const pst = PIECE_SQUARE_TABLES[pt];
      if (pst) {
        // PST is from white's perspective, rank 0 = rank 1 (bottom)
        // For white: index = (7 - rank) * 8 + file (table row 0 = rank 8)
        // For black: index = rank * 8 + file (flipped)
        const idx = color === WHITE
          ? (7 - rank) * 8 + file
          : rank * 8 + file;
        score += sign * pst[idx]!;
      }

      if (pt === BISHOP) {
        if (color === WHITE) whiteBishops++;
        else blackBishops++;
      }
    }
  }

  // Bishop pair bonus
  if (whiteBishops >= 2) score += BISHOP_PAIR_BONUS;
  if (blackBishops >= 2) score -= BISHOP_PAIR_BONUS;

  return score;
}
