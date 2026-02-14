import { Board } from './board.ts';
import {
  type Color, type Move, type Square88, type Piece,
  WHITE, BLACK, EMPTY, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
  pieceColor, pieceType, makePiece, isValidSquare, squareRank,
  MOVE_NORMAL, MOVE_CAPTURE, MOVE_DOUBLE_PAWN, MOVE_EN_PASSANT,
  MOVE_CASTLE_KING, MOVE_CASTLE_QUEEN,
  MOVE_PROMOTE_KNIGHT, MOVE_PROMOTE_BISHOP, MOVE_PROMOTE_ROOK, MOVE_PROMOTE_QUEEN,
  MOVE_PROMOTE_CAPTURE_KNIGHT, MOVE_PROMOTE_CAPTURE_BISHOP, MOVE_PROMOTE_CAPTURE_ROOK, MOVE_PROMOTE_CAPTURE_QUEEN,
  CASTLE_WHITE_KING, CASTLE_WHITE_QUEEN, CASTLE_BLACK_KING, CASTLE_BLACK_QUEEN,
} from './types.ts';
import {
  PIECE_OFFSETS, IS_SLIDER,
  CASTLE_CONFIG, CASTLE_EMPTY, CASTLE_SAFE,
} from './constants.ts';

function addMove(moves: Move[], from: Square88, to: Square88, flag: number, piece: Piece, captured: Piece): void {
  moves.push({ from, to, flag, piece, captured });
}

function addPawnPromotions(moves: Move[], from: Square88, to: Square88, piece: Piece, captured: Piece): void {
  if (captured !== EMPTY) {
    addMove(moves, from, to, MOVE_PROMOTE_CAPTURE_QUEEN, piece, captured);
    addMove(moves, from, to, MOVE_PROMOTE_CAPTURE_ROOK, piece, captured);
    addMove(moves, from, to, MOVE_PROMOTE_CAPTURE_BISHOP, piece, captured);
    addMove(moves, from, to, MOVE_PROMOTE_CAPTURE_KNIGHT, piece, captured);
  } else {
    addMove(moves, from, to, MOVE_PROMOTE_QUEEN, piece, captured);
    addMove(moves, from, to, MOVE_PROMOTE_ROOK, piece, captured);
    addMove(moves, from, to, MOVE_PROMOTE_BISHOP, piece, captured);
    addMove(moves, from, to, MOVE_PROMOTE_KNIGHT, piece, captured);
  }
}

export function generatePseudoLegalMoves(board: Board, capturesOnly = false): Move[] {
  const moves: Move[] = [];
  const us = board.turn;
  const them = (1 - us) as Color;

  // Iterate through piece lists
  for (let pieceCode = (us << 3) | 1; pieceCode <= ((us << 3) | 6); pieceCode++) {
    const list = board.pieceList[pieceCode]!;
    const pt = pieceType(pieceCode);

    for (let i = 0; i < list.length; i++) {
      const from = list[i]!;

      if (pt === PAWN) {
        generatePawnMoves(board, moves, from, us, them, pieceCode, capturesOnly);
        continue;
      }

      const offsets = PIECE_OFFSETS[pt]!;
      const slider = IS_SLIDER[pt]!;

      for (const offset of offsets) {
        let to = from + offset;
        while (isValidSquare(to)) {
          const target = board.squares[to]!;
          if (target === EMPTY) {
            if (!capturesOnly) {
              addMove(moves, from, to, MOVE_NORMAL, pieceCode, EMPTY);
            }
          } else {
            if (pieceColor(target) === them) {
              addMove(moves, from, to, MOVE_CAPTURE, pieceCode, target);
            }
            break; // blocked by own or opponent piece
          }
          if (!slider) break;
          to += offset;
        }
      }
    }
  }

  // Castling
  if (!capturesOnly) {
    generateCastlingMoves(board, moves, us, them);
  }

  return moves;
}

function generatePawnMoves(
  board: Board, moves: Move[], from: Square88, us: Color, them: Color, piece: Piece, capturesOnly: boolean
): void {
  const direction = us === WHITE ? 16 : -16;
  const startRank = us === WHITE ? 1 : 6;
  const promoRank = us === WHITE ? 7 : 0;
  const rank = squareRank(from);

  // Forward moves (non-captures)
  if (!capturesOnly) {
    const oneStep = from + direction;
    if (isValidSquare(oneStep) && board.squares[oneStep] === EMPTY) {
      if (squareRank(oneStep) === promoRank) {
        addPawnPromotions(moves, from, oneStep, piece, EMPTY);
      } else {
        addMove(moves, from, oneStep, MOVE_NORMAL, piece, EMPTY);
        // Double push from start rank
        if (rank === startRank) {
          const twoStep = from + direction * 2;
          if (board.squares[twoStep] === EMPTY) {
            addMove(moves, from, twoStep, MOVE_DOUBLE_PAWN, piece, EMPTY);
          }
        }
      }
    }
  }

  // Captures (diagonal)
  const captureOffsets = us === WHITE ? [15, 17] : [-15, -17];
  for (const offset of captureOffsets) {
    const to = from + offset;
    if (!isValidSquare(to)) continue;
    const target = board.squares[to]!;
    if (target !== EMPTY && pieceColor(target) === them) {
      if (squareRank(to) === promoRank) {
        addPawnPromotions(moves, from, to, piece, target);
      } else {
        addMove(moves, from, to, MOVE_CAPTURE, piece, target);
      }
    }
    // En passant
    if (to === board.enPassant) {
      const epCaptured = makePiece(them, PAWN);
      addMove(moves, from, to, MOVE_EN_PASSANT, piece, epCaptured);
    }
  }

  // In capturesOnly mode, still generate promotion pushes (they are important tactically)
  if (capturesOnly) {
    const oneStep = from + direction;
    if (isValidSquare(oneStep) && board.squares[oneStep] === EMPTY && squareRank(oneStep) === promoRank) {
      addPawnPromotions(moves, from, oneStep, piece, EMPTY);
    }
  }
}

function generateCastlingMoves(board: Board, moves: Move[], us: Color, them: Color): void {
  const king = makePiece(us, KING);

  if (us === WHITE) {
    if ((board.castling & CASTLE_WHITE_KING) && canCastle(board, CASTLE_EMPTY.whiteKingSide, CASTLE_SAFE.whiteKingSide, them)) {
      addMove(moves, CASTLE_CONFIG.whiteKingSide.kingFrom, CASTLE_CONFIG.whiteKingSide.kingTo, MOVE_CASTLE_KING, king, EMPTY);
    }
    if ((board.castling & CASTLE_WHITE_QUEEN) && canCastle(board, CASTLE_EMPTY.whiteQueenSide, CASTLE_SAFE.whiteQueenSide, them)) {
      addMove(moves, CASTLE_CONFIG.whiteQueenSide.kingFrom, CASTLE_CONFIG.whiteQueenSide.kingTo, MOVE_CASTLE_QUEEN, king, EMPTY);
    }
  } else {
    if ((board.castling & CASTLE_BLACK_KING) && canCastle(board, CASTLE_EMPTY.blackKingSide, CASTLE_SAFE.blackKingSide, them)) {
      addMove(moves, CASTLE_CONFIG.blackKingSide.kingFrom, CASTLE_CONFIG.blackKingSide.kingTo, MOVE_CASTLE_KING, king, EMPTY);
    }
    if ((board.castling & CASTLE_BLACK_QUEEN) && canCastle(board, CASTLE_EMPTY.blackQueenSide, CASTLE_SAFE.blackQueenSide, them)) {
      addMove(moves, CASTLE_CONFIG.blackQueenSide.kingFrom, CASTLE_CONFIG.blackQueenSide.kingTo, MOVE_CASTLE_QUEEN, king, EMPTY);
    }
  }
}

function canCastle(board: Board, emptySquares: number[], safeSquares: number[], enemy: Color): boolean {
  for (const sq of emptySquares) {
    if (board.squares[sq] !== EMPTY) return false;
  }
  for (const sq of safeSquares) {
    if (board.isSquareAttacked(sq, enemy)) return false;
  }
  return true;
}

export function generateLegalMoves(board: Board, capturesOnly = false): Move[] {
  const pseudoLegal = generatePseudoLegalMoves(board, capturesOnly);
  const legal: Move[] = [];
  const us = board.turn;

  for (const move of pseudoLegal) {
    board.makeMove(move);
    // After making the move, check if OUR king is attacked (illegal)
    if (!board.isSquareAttacked(board.kings[us]!, board.turn)) {
      legal.push(move);
    }
    board.undoMove();
  }

  return legal;
}
