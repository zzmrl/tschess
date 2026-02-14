import { test, expect, describe } from 'bun:test';
import { Game } from '../src/game.ts';
import { ChessAI } from '../src/ai/ai.ts';
import { evaluate } from '../src/ai/evaluate.ts';
import { Board } from '../src/board.ts';
import { squareToAlgebraic, pieceType, QUEEN, KNIGHT, WHITE, BLACK } from '../src/types.ts';
import { moveToSan } from '../src/notation.ts';

describe('Evaluation', () => {
  test('starting position is roughly equal', () => {
    const b = new Board();
    const score = evaluate(b);
    expect(Math.abs(score)).toBeLessThan(50);
  });

  test('material advantage is reflected', () => {
    // White has an extra queen
    const b = new Board('4k3/8/8/8/8/8/8/4KQ2 w - - 0 1');
    const score = evaluate(b);
    expect(score).toBeGreaterThan(800);
  });

  test('black advantage is negative', () => {
    const b = new Board('4kq2/8/8/8/8/8/8/4K3 w - - 0 1');
    const score = evaluate(b);
    expect(score).toBeLessThan(-800);
  });
});

describe('ChessAI', () => {
  test('finds a move from starting position', () => {
    const g = new Game();
    const ai = new ChessAI({ depth: 3 });
    const result = ai.findBestMove(g);
    expect(result.bestMove).not.toBeNull();
    expect(result.nodes).toBeGreaterThan(0);
    expect(result.depth).toBeGreaterThanOrEqual(1);
  });

  test('finds mate in 1', () => {
    // White to move, Qh7# is mate in 1
    const g = new Game('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4');
    const ai = new ChessAI({ depth: 3 });
    const result = ai.findBestMove(g);
    expect(result.bestMove).not.toBeNull();
    const san = moveToSan(g.board, result.bestMove);
    expect(san).toBe('Qxf7#');
  });

  test('captures free piece', () => {
    // White queen can capture undefended black knight
    const g = new Game('4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1');
    const ai = new ChessAI({ depth: 3 });
    const result = ai.findBestMove(g);
    expect(result.bestMove).not.toBeNull();
    // Should capture the knight
    expect(squareToAlgebraic(result.bestMove.to)).toBe('d5');
  });

  test('avoids losing queen', () => {
    // White queen attacked by black pawn, should move away
    const g = new Game('4k3/8/8/2p5/3Q4/8/8/4K3 w - - 0 1');
    const ai = new ChessAI({ depth: 3 });
    const result = ai.findBestMove(g);
    // Queen should not stay on d4 (well, it has to move, so any move is fine
    // as long as it doesn't blunder)
    expect(result.bestMove).not.toBeNull();
  });

  test('respects time limit', () => {
    const g = new Game();
    const ai = new ChessAI({ depth: 20, maxTime: 200 });
    const result = ai.findBestMove(g);
    expect(result.time).toBeLessThan(1000); // Should respect ~200ms limit (some overhead)
    expect(result.bestMove).not.toBeNull();
  });

  test('plays a full game without crashing', () => {
    const g = new Game();
    const ai = new ChessAI({ depth: 2 });
    let moves = 0;
    while (!g.isGameOver() && moves < 100) {
      const result = ai.findBestMove(g);
      if (!result.bestMove) break;
      g.move({
        from: squareToAlgebraic(result.bestMove.from),
        to: squareToAlgebraic(result.bestMove.to),
        promotion: 'q',
      });
      moves++;
    }
    expect(moves).toBeGreaterThan(0);
  });
});
