import { Board } from './board.ts';
import { generateLegalMoves } from './movegen.ts';
import {
  type Color, type GameStatus,
  WHITE, BLACK, EMPTY, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
  pieceType, pieceColor,
  makeSquare,
} from './types.ts';

export function isCheck(board: Board): boolean {
  return board.isInCheck();
}

export function isCheckmate(board: Board): boolean {
  if (!board.isInCheck()) return false;
  return generateLegalMoves(board).length === 0;
}

export function isStalemate(board: Board): boolean {
  if (board.isInCheck()) return false;
  return generateLegalMoves(board).length === 0;
}

export function isFiftyMoveRule(board: Board): boolean {
  return board.halfMoveClock >= 100;
}

export function isInsufficientMaterial(board: Board): boolean {
  // Count pieces by type
  let whiteBishops = 0, whiteKnights = 0, blackBishops = 0, blackKnights = 0;
  let otherWhite = 0, otherBlack = 0;

  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const sq = makeSquare(rank, file);
      const piece = board.squares[sq]!;
      if (piece === EMPTY) continue;
      const color = pieceColor(piece);
      const pt = pieceType(piece);
      if (pt === KING) continue;

      if (color === WHITE) {
        if (pt === BISHOP) whiteBishops++;
        else if (pt === KNIGHT) whiteKnights++;
        else otherWhite++;
      } else {
        if (pt === BISHOP) blackBishops++;
        else if (pt === KNIGHT) blackKnights++;
        else otherBlack++;
      }
    }
  }

  // If any side has pawns, rooks, or queens, material is sufficient
  if (otherWhite > 0 || otherBlack > 0) return false;

  const whiteMinors = whiteBishops + whiteKnights;
  const blackMinors = blackBishops + blackKnights;

  // K vs K
  if (whiteMinors === 0 && blackMinors === 0) return true;
  // K+minor vs K
  if (whiteMinors <= 1 && blackMinors === 0) return true;
  if (whiteMinors === 0 && blackMinors <= 1) return true;

  return false;
}

export function isThreefoldRepetition(board: Board): boolean {
  const currentHash = board.hash;
  let count = 1;
  for (const state of board.history) {
    if (state.hash === currentHash) {
      count++;
      if (count >= 3) return true;
    }
  }
  return false;
}

export function isDraw(board: Board): { isDraw: boolean; reason?: GameStatus['drawReason'] } {
  if (isStalemate(board)) return { isDraw: true, reason: 'stalemate' };
  if (isFiftyMoveRule(board)) return { isDraw: true, reason: 'fifty-move' };
  if (isThreefoldRepetition(board)) return { isDraw: true, reason: 'threefold' };
  if (isInsufficientMaterial(board)) return { isDraw: true, reason: 'insufficient' };
  return { isDraw: false };
}

export function getGameStatus(board: Board): GameStatus {
  const inCheck = isCheck(board);
  const legalMoves = generateLegalMoves(board);
  const noMoves = legalMoves.length === 0;

  const isMate = inCheck && noMoves;
  const isStalemateResult = !inCheck && noMoves;

  let drawResult = { isDraw: false as boolean, reason: undefined as GameStatus['drawReason'] };
  if (isStalemateResult) {
    drawResult = { isDraw: true, reason: 'stalemate' };
  } else if (!isMate) {
    if (isFiftyMoveRule(board)) drawResult = { isDraw: true, reason: 'fifty-move' };
    else if (isThreefoldRepetition(board)) drawResult = { isDraw: true, reason: 'threefold' };
    else if (isInsufficientMaterial(board)) drawResult = { isDraw: true, reason: 'insufficient' };
  }

  return {
    isCheck: inCheck,
    isCheckmate: isMate,
    isStalemate: isStalemateResult,
    isDraw: drawResult.isDraw,
    drawReason: drawResult.reason,
    turn: board.turn === WHITE ? 'white' : 'black',
    fen: board.toFen(),
    moveNumber: board.fullMoveNumber,
  };
}
