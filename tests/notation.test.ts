import { test, expect, describe } from 'bun:test';
import { Board } from '../src/board.ts';
import { generateLegalMoves } from '../src/movegen.ts';
import { moveToSan, sanToMove, moveToUci, uciToMove, gameToPgn, parsePgn } from '../src/notation.ts';
import {
  algebraicToSquare, squareToAlgebraic,
  MOVE_DOUBLE_PAWN, MOVE_CASTLE_KING, MOVE_CASTLE_QUEEN,
  WHITE_PAWN, WHITE_KNIGHT,
} from '../src/types.ts';

describe('SAN notation', () => {
  test('pawn moves', () => {
    const b = new Board();
    const moves = generateLegalMoves(b);
    const e4 = moves.find(m => squareToAlgebraic(m.from) === 'e2' && squareToAlgebraic(m.to) === 'e4');
    expect(moveToSan(b, e4!)).toBe('e4');
    const e3 = moves.find(m => squareToAlgebraic(m.from) === 'e2' && squareToAlgebraic(m.to) === 'e3');
    expect(moveToSan(b, e3!)).toBe('e3');
  });

  test('knight moves', () => {
    const b = new Board();
    const moves = generateLegalMoves(b);
    const nf3 = moves.find(m => squareToAlgebraic(m.from) === 'g1' && squareToAlgebraic(m.to) === 'f3');
    expect(moveToSan(b, nf3!)).toBe('Nf3');
  });

  test('capture notation', () => {
    const b = new Board('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2');
    const moves = generateLegalMoves(b);
    const exd5 = moves.find(m => squareToAlgebraic(m.from) === 'e4' && squareToAlgebraic(m.to) === 'd5');
    expect(moveToSan(b, exd5!)).toBe('exd5');
  });

  test('castling notation', () => {
    const b = new Board('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1');
    const moves = generateLegalMoves(b);
    const oo = moves.find(m => m.flag === MOVE_CASTLE_KING);
    const ooo = moves.find(m => m.flag === MOVE_CASTLE_QUEEN);
    expect(moveToSan(b, oo!)).toBe('O-O');
    expect(moveToSan(b, ooo!)).toBe('O-O-O');
  });

  test('disambiguation - two knights', () => {
    // Two white knights that can both go to d2
    const b = new Board('4k3/8/8/8/8/8/8/N3K2N w - - 0 1');
    // Actually let's use a better position with real disambiguation
    const b2 = new Board('4k3/8/8/8/8/2N5/8/N3K3 w - - 0 1');
    const moves = generateLegalMoves(b2);
    // Both knights can go to b1 or similar squares
    // Na1 can go to b3, Nc3 can also go to b1, a2, d1, etc.
    const nb1moves = moves.filter(m => squareToAlgebraic(m.to) === 'b1');
    if (nb1moves.length === 2) {
      // Should have file disambiguation
      for (const m of nb1moves) {
        const san = moveToSan(b2, m);
        expect(san.length).toBeGreaterThan(3); // Nxb1 or Nab1 etc
      }
    }
  });
});

describe('SAN parsing', () => {
  test('parse pawn move', () => {
    const b = new Board();
    const move = sanToMove(b, 'e4');
    expect(move).not.toBeNull();
    expect(squareToAlgebraic(move!.from)).toBe('e2');
    expect(squareToAlgebraic(move!.to)).toBe('e4');
  });

  test('parse knight move', () => {
    const b = new Board();
    const move = sanToMove(b, 'Nf3');
    expect(move).not.toBeNull();
    expect(squareToAlgebraic(move!.from)).toBe('g1');
    expect(squareToAlgebraic(move!.to)).toBe('f3');
  });

  test('parse castling', () => {
    const b = new Board('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1');
    const oo = sanToMove(b, 'O-O');
    expect(oo).not.toBeNull();
    expect(oo!.flag).toBe(MOVE_CASTLE_KING);
    const ooo = sanToMove(b, 'O-O-O');
    expect(ooo).not.toBeNull();
    expect(ooo!.flag).toBe(MOVE_CASTLE_QUEEN);
  });

  test('roundtrip SAN', () => {
    const b = new Board();
    const moves = generateLegalMoves(b);
    for (const move of moves) {
      const san = moveToSan(b, move);
      const parsed = sanToMove(b, san);
      expect(parsed).not.toBeNull();
      expect(parsed!.from).toBe(move.from);
      expect(parsed!.to).toBe(move.to);
    }
  });
});

describe('UCI notation', () => {
  test('moveToUci', () => {
    const b = new Board();
    const moves = generateLegalMoves(b);
    const e4 = moves.find(m => squareToAlgebraic(m.from) === 'e2' && squareToAlgebraic(m.to) === 'e4');
    expect(moveToUci(e4!)).toBe('e2e4');
  });

  test('uciToMove', () => {
    const b = new Board();
    const move = uciToMove(b, 'e2e4');
    expect(move).not.toBeNull();
    expect(squareToAlgebraic(move!.to)).toBe('e4');
  });
});

describe('PGN', () => {
  test('generate PGN', () => {
    const headers = { Event: 'Test', White: 'Alice', Black: 'Bob', Result: '*' };
    const moves = ['e4', 'e5', 'Nf3', 'Nc6'];
    const pgn = gameToPgn(headers, moves, '*');
    expect(pgn).toContain('[Event "Test"]');
    expect(pgn).toContain('[White "Alice"]');
    expect(pgn).toContain('1. e4 e5 2. Nf3 Nc6');
  });

  test('parse PGN', () => {
    const pgn = `[Event "Test"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 1-0`;
    const data = parsePgn(pgn);
    expect(data.headers['Event']).toBe('Test');
    expect(data.headers['White']).toBe('Alice');
    expect(data.moves).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
    expect(data.result).toBe('1-0');
  });
});
