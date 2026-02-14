import { test, expect, describe } from 'bun:test';
import { Board } from '../src/board.ts';
import { generateLegalMoves, generatePseudoLegalMoves } from '../src/movegen.ts';
import {
  algebraicToSquare, squareToAlgebraic, WHITE, BLACK,
  MOVE_CASTLE_KING, MOVE_CASTLE_QUEEN, MOVE_EN_PASSANT,
  MOVE_PROMOTE_QUEEN, MOVE_DOUBLE_PAWN, MOVE_CAPTURE,
  WHITE_PAWN, WHITE_KING, BLACK_PAWN,
  isPromotion,
} from '../src/types.ts';

function moveStr(m: { from: number; to: number; flag: number }): string {
  let s = squareToAlgebraic(m.from) + squareToAlgebraic(m.to);
  if (isPromotion(m.flag)) {
    const promoChars: Record<number, string> = { 6: 'n', 7: 'b', 8: 'r', 9: 'q', 10: 'n', 11: 'b', 12: 'r', 13: 'q' };
    s += promoChars[m.flag] || '';
  }
  return s;
}

describe('Move Generation', () => {
  test('starting position has 20 legal moves', () => {
    const b = new Board();
    const moves = generateLegalMoves(b);
    expect(moves.length).toBe(20);
  });

  test('starting position pawn moves', () => {
    const b = new Board();
    const moves = generateLegalMoves(b);
    const pawnMoves = moves.filter(m => m.piece === WHITE_PAWN);
    expect(pawnMoves.length).toBe(16); // 8 single + 8 double
  });

  test('knight moves from starting position', () => {
    const b = new Board();
    const moves = generateLegalMoves(b);
    const knightMoves = moves.filter(m => squareToAlgebraic(m.from) === 'b1' || squareToAlgebraic(m.from) === 'g1');
    expect(knightMoves.length).toBe(4); // 2 per knight
  });

  test('position with captures available', () => {
    const b = new Board('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2');
    const moves = generateLegalMoves(b);
    const captures = moves.filter(m => m.captured !== 0);
    expect(captures.length).toBeGreaterThan(0);
    // e4xd5 should be possible
    const exd5 = captures.find(m => squareToAlgebraic(m.from) === 'e4' && squareToAlgebraic(m.to) === 'd5');
    expect(exd5).toBeDefined();
  });

  test('en passant', () => {
    // White pawn on e5, black just played d7-d5
    const b = new Board('rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3');
    const moves = generateLegalMoves(b);
    const ep = moves.find(m => m.flag === MOVE_EN_PASSANT);
    expect(ep).toBeDefined();
    expect(squareToAlgebraic(ep!.from)).toBe('e5');
    expect(squareToAlgebraic(ep!.to)).toBe('d6');
  });

  test('castling - both sides available', () => {
    const b = new Board('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1');
    const moves = generateLegalMoves(b);
    const kingSide = moves.find(m => m.flag === MOVE_CASTLE_KING);
    const queenSide = moves.find(m => m.flag === MOVE_CASTLE_QUEEN);
    expect(kingSide).toBeDefined();
    expect(queenSide).toBeDefined();
  });

  test('castling blocked by pieces', () => {
    const b = new Board(); // starting position - castling blocked
    const moves = generateLegalMoves(b);
    const castles = moves.filter(m => m.flag === MOVE_CASTLE_KING || m.flag === MOVE_CASTLE_QUEEN);
    expect(castles.length).toBe(0);
  });

  test('castling blocked by check', () => {
    // King in check from queen - can't castle
    const b = new Board('r3k2r/pppppppp/8/8/4q3/8/PPPP1PPP/R3K2R w KQkq - 0 1');
    const moves = generateLegalMoves(b);
    const castles = moves.filter(m => m.flag === MOVE_CASTLE_KING || m.flag === MOVE_CASTLE_QUEEN);
    expect(castles.length).toBe(0);
  });

  test('promotion', () => {
    const b = new Board('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    const moves = generateLegalMoves(b);
    const promos = moves.filter(m => isPromotion(m.flag));
    expect(promos.length).toBe(4); // Q, R, B, N
  });

  test('king cannot move into check', () => {
    const b = new Board('4k3/8/8/8/8/8/8/4K2r w - - 0 1');
    const moves = generateLegalMoves(b);
    // King shouldn't be able to move to f1 (attacked by rook)
    const kf1 = moves.find(m => squareToAlgebraic(m.to) === 'f1' && m.piece === WHITE_KING);
    expect(kf1).toBeUndefined();
  });

  test('pinned piece cannot move', () => {
    // White bishop on d2 is pinned by black rook on d8 (king on d1)
    const b = new Board('3r4/8/8/8/8/8/3B4/3K4 w - - 0 1');
    const moves = generateLegalMoves(b);
    // Bishop should not be able to move off the d-file (it's pinned)
    const bishopMoves = moves.filter(m => squareToAlgebraic(m.from) === 'd2');
    // Bishop can only move along d-file: d3, d4, d5, d6, d7, d8 (capture)
    for (const bm of bishopMoves) {
      // A bishop on d2 that's pinned along d-file actually can't move at all
      // because it's a diagonal piece pinned on a file
    }
    // Actually a bishop pinned on a file cannot move at all
    expect(bishopMoves.length).toBe(0);
  });

  test('double check - only king can move', () => {
    // White king on e1, black knight on d3, black bishop on b4 giving check
    // Actually let's use a simpler double check position
    const b = new Board('4k3/8/8/8/1b6/3n4/8/4K3 w - - 0 1');
    const moves = generateLegalMoves(b);
    // In double check, only king moves are legal
    const nonKingMoves = moves.filter(m => m.piece !== WHITE_KING);
    expect(nonKingMoves.length).toBe(0);
  });

  test('captures only mode', () => {
    const b = new Board('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2');
    const moves = generateLegalMoves(b, true);
    for (const m of moves) {
      expect(m.captured !== 0 || isPromotion(m.flag)).toBe(true);
    }
  });
});
