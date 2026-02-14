import { test, expect, describe } from 'bun:test';
import { Board } from '../src/board.ts';
import { generateLegalMoves } from '../src/movegen.ts';
import { squareToAlgebraic, isPromotion, promotionPieceType, KNIGHT, BISHOP, ROOK, QUEEN } from '../src/types.ts';

function perft(board: Board, depth: number): number {
  if (depth === 0) return 1;

  const moves = generateLegalMoves(board);
  if (depth === 1) return moves.length;

  let nodes = 0;
  for (const move of moves) {
    board.makeMove(move);
    nodes += perft(board, depth - 1);
    board.undoMove();
  }
  return nodes;
}

function perftDivide(board: Board, depth: number): Map<string, number> {
  const result = new Map<string, number>();
  const moves = generateLegalMoves(board);

  for (const move of moves) {
    let key = squareToAlgebraic(move.from) + squareToAlgebraic(move.to);
    if (isPromotion(move.flag)) {
      const pt = promotionPieceType(move.flag);
      const chars: Record<number, string> = { [KNIGHT]: 'n', [BISHOP]: 'b', [ROOK]: 'r', [QUEEN]: 'q' };
      key += chars[pt];
    }
    board.makeMove(move);
    const nodes = depth > 1 ? perft(board, depth - 1) : 1;
    board.undoMove();
    result.set(key, nodes);
  }

  return result;
}

describe('Perft - Starting Position', () => {
  test('depth 1: 20 nodes', () => {
    const b = new Board();
    expect(perft(b, 1)).toBe(20);
  });

  test('depth 2: 400 nodes', () => {
    const b = new Board();
    expect(perft(b, 2)).toBe(400);
  });

  test('depth 3: 8,902 nodes', () => {
    const b = new Board();
    expect(perft(b, 3)).toBe(8902);
  });

  test('depth 4: 197,281 nodes', () => {
    const b = new Board();
    expect(perft(b, 4)).toBe(197281);
  });
});

describe('Perft - Kiwipete (position 2)', () => {
  // r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -
  const fen = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';

  test('depth 1: 48 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 1)).toBe(48);
  });

  test('depth 2: 2,039 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 2)).toBe(2039);
  });

  test('depth 3: 97,862 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 3)).toBe(97862);
  });
});

describe('Perft - Position 3', () => {
  const fen = '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1';

  test('depth 1: 14 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 1)).toBe(14);
  });

  test('depth 2: 191 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 2)).toBe(191);
  });

  test('depth 3: 2,812 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 3)).toBe(2812);
  });

  test('depth 4: 43,238 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 4)).toBe(43238);
  });
});

describe('Perft - Position 4', () => {
  const fen = 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1';

  test('depth 1: 6 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 1)).toBe(6);
  });

  test('depth 2: 264 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 2)).toBe(264);
  });

  test('depth 3: 9,467 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 3)).toBe(9467);
  });
});

describe('Perft - Position 5', () => {
  const fen = 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8';

  test('depth 1: 44 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 1)).toBe(44);
  });

  test('depth 2: 1,486 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 2)).toBe(1486);
  });

  test('depth 3: 62,379 nodes', () => {
    const b = new Board(fen);
    expect(perft(b, 3)).toBe(62379);
  });
});
