import { test, expect, describe } from 'bun:test';
import { Board } from '../src/board.ts';
import { isCheck, isCheckmate, isStalemate, isDraw, isInsufficientMaterial, getGameStatus } from '../src/validation.ts';
import { generateLegalMoves } from '../src/movegen.ts';
import { WHITE, BLACK, algebraicToSquare, MOVE_NORMAL, WHITE_KING, BLACK_KING, EMPTY } from '../src/types.ts';

describe('Validation', () => {
  test('isCheck - king in check', () => {
    const b = new Board('4k3/8/8/8/8/8/4q3/4K3 w - - 0 1');
    expect(isCheck(b)).toBe(true);
  });

  test('isCheck - king not in check', () => {
    const b = new Board();
    expect(isCheck(b)).toBe(false);
  });

  test('isCheckmate - scholar\'s mate', () => {
    // After Qxf7#
    const b = new Board('r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4');
    expect(isCheckmate(b)).toBe(true);
  });

  test('isCheckmate - not checkmate (can block)', () => {
    // King in check but can block or escape
    const b = new Board('4k3/8/8/8/8/8/4q3/4K3 w - - 0 1');
    expect(isCheckmate(b)).toBe(false); // King can move
  });

  test('isStalemate - basic stalemate', () => {
    // Black to move, king on a8, white queen on b6, white king on c8 equivalent
    const b = new Board('k7/8/1Q6/8/8/8/8/K7 b - - 0 1');
    expect(isStalemate(b)).toBe(true);
  });

  test('isStalemate - not stalemate (has moves)', () => {
    const b = new Board();
    expect(isStalemate(b)).toBe(false);
  });

  test('insufficient material - K vs K', () => {
    const b = new Board('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(isInsufficientMaterial(b)).toBe(true);
  });

  test('insufficient material - K+B vs K', () => {
    const b = new Board('4k3/8/8/8/8/8/8/4KB2 w - - 0 1');
    expect(isInsufficientMaterial(b)).toBe(true);
  });

  test('insufficient material - K+N vs K', () => {
    const b = new Board('4k3/8/8/8/8/8/8/4KN2 w - - 0 1');
    expect(isInsufficientMaterial(b)).toBe(true);
  });

  test('sufficient material - K+R vs K', () => {
    const b = new Board('4k3/8/8/8/8/8/8/4KR2 w - - 0 1');
    expect(isInsufficientMaterial(b)).toBe(false);
  });

  test('sufficient material - K+P vs K', () => {
    const b = new Board('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    expect(isInsufficientMaterial(b)).toBe(false);
  });

  test('getGameStatus - normal game', () => {
    const b = new Board();
    const status = getGameStatus(b);
    expect(status.isCheck).toBe(false);
    expect(status.isCheckmate).toBe(false);
    expect(status.isStalemate).toBe(false);
    expect(status.isDraw).toBe(false);
    expect(status.turn).toBe('white');
    expect(status.moveNumber).toBe(1);
  });

  test('getGameStatus - checkmate', () => {
    const b = new Board('r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4');
    const status = getGameStatus(b);
    expect(status.isCheckmate).toBe(true);
    expect(status.isCheck).toBe(true);
    expect(status.isDraw).toBe(false);
  });

  test('fifty-move rule', () => {
    const b = new Board('4k3/8/8/8/8/8/8/4K3 w - - 100 50');
    const drawResult = isDraw(b);
    expect(drawResult.isDraw).toBe(true);
    expect(drawResult.reason).toBe('fifty-move');
  });
});
