import { test, expect, describe } from 'bun:test';
import { Board } from '../src/board.ts';
import {
  WHITE, BLACK, EMPTY, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
  WHITE_PAWN, WHITE_KNIGHT, WHITE_BISHOP, WHITE_ROOK, WHITE_QUEEN, WHITE_KING,
  BLACK_PAWN, BLACK_KNIGHT, BLACK_BISHOP, BLACK_ROOK, BLACK_QUEEN, BLACK_KING,
  pieceType, pieceColor, makeSquare, algebraicToSquare, squareToAlgebraic,
  CASTLE_ALL, CASTLE_WHITE_KING, CASTLE_WHITE_QUEEN, CASTLE_BLACK_KING, CASTLE_BLACK_QUEEN,
  MOVE_NORMAL, MOVE_CAPTURE, MOVE_DOUBLE_PAWN, MOVE_EN_PASSANT,
  MOVE_CASTLE_KING, MOVE_CASTLE_QUEEN,
  MOVE_PROMOTE_QUEEN,
  type Move,
} from '../src/types.ts';
import { STARTING_FEN } from '../src/constants.ts';

describe('Board', () => {
  test('loads starting position', () => {
    const b = new Board();
    expect(b.toFen()).toBe(STARTING_FEN);
    expect(b.turn).toBe(WHITE);
    expect(b.castling).toBe(CASTLE_ALL);
    expect(b.enPassant).toBe(-1);
  });

  test('pieces are in correct squares', () => {
    const b = new Board();
    expect(b.getPiece(algebraicToSquare('e1'))).toBe(WHITE_KING);
    expect(b.getPiece(algebraicToSquare('d1'))).toBe(WHITE_QUEEN);
    expect(b.getPiece(algebraicToSquare('a1'))).toBe(WHITE_ROOK);
    expect(b.getPiece(algebraicToSquare('e8'))).toBe(BLACK_KING);
    expect(b.getPiece(algebraicToSquare('e2'))).toBe(WHITE_PAWN);
    expect(b.getPiece(algebraicToSquare('e7'))).toBe(BLACK_PAWN);
    expect(b.getPiece(algebraicToSquare('e4'))).toBe(EMPTY);
  });

  test('loads custom FEN', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
    const b = new Board(fen);
    expect(b.toFen()).toBe(fen);
    expect(b.turn).toBe(BLACK);
    expect(b.getPiece(algebraicToSquare('e4'))).toBe(WHITE_PAWN);
    expect(b.getPiece(algebraicToSquare('e2'))).toBe(EMPTY);
    expect(b.enPassant).toBe(algebraicToSquare('e3'));
  });

  test('FEN roundtrip', () => {
    const fens = [
      STARTING_FEN,
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
      'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
      '8/8/8/8/8/8/8/4K2k w - - 0 1',
      'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
    ];
    for (const fen of fens) {
      const b = new Board(fen);
      expect(b.toFen()).toBe(fen);
    }
  });

  test('makeMove and undoMove - simple pawn move', () => {
    const b = new Board();
    const move: Move = {
      from: algebraicToSquare('e2'),
      to: algebraicToSquare('e4'),
      flag: MOVE_DOUBLE_PAWN,
      piece: WHITE_PAWN,
      captured: EMPTY,
    };
    b.makeMove(move);
    expect(b.getPiece(algebraicToSquare('e4'))).toBe(WHITE_PAWN);
    expect(b.getPiece(algebraicToSquare('e2'))).toBe(EMPTY);
    expect(b.turn).toBe(BLACK);
    expect(b.enPassant).toBe(algebraicToSquare('e3'));

    b.undoMove();
    expect(b.toFen()).toBe(STARTING_FEN);
  });

  test('makeMove and undoMove - capture', () => {
    const fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2';
    const b = new Board(fen);
    const move: Move = {
      from: algebraicToSquare('e4'),
      to: algebraicToSquare('d5'),
      flag: MOVE_CAPTURE,
      piece: WHITE_PAWN,
      captured: BLACK_PAWN,
    };
    b.makeMove(move);
    expect(b.getPiece(algebraicToSquare('d5'))).toBe(WHITE_PAWN);
    expect(b.getPiece(algebraicToSquare('e4'))).toBe(EMPTY);

    b.undoMove();
    expect(b.toFen()).toBe(fen);
  });

  test('isSquareAttacked - starting position', () => {
    const b = new Board();
    // d3 is attacked by white pawn on e2
    // Actually c2 and e2 pawns
    expect(b.isSquareAttacked(algebraicToSquare('d3'), WHITE)).toBe(true);
    expect(b.isSquareAttacked(algebraicToSquare('f3'), WHITE)).toBe(true);
    // e4 is not attacked by white at start
    expect(b.isSquareAttacked(algebraicToSquare('e4'), WHITE)).toBe(false);
    // a6 is attacked by black knight on b8
    expect(b.isSquareAttacked(algebraicToSquare('a6'), BLACK)).toBe(true);
  });

  test('isInCheck', () => {
    // Position with white king in check from black queen
    const b = new Board('4k3/8/8/8/8/8/4q3/4K3 w - - 0 1');
    expect(b.isInCheck(WHITE)).toBe(true);
    expect(b.isInCheck(BLACK)).toBe(false);
  });

  test('castling move king side', () => {
    const fen = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1';
    const b = new Board(fen);
    const move: Move = {
      from: algebraicToSquare('e1'),
      to: algebraicToSquare('g1'),
      flag: MOVE_CASTLE_KING,
      piece: WHITE_KING,
      captured: EMPTY,
    };
    b.makeMove(move);
    expect(b.getPiece(algebraicToSquare('g1'))).toBe(WHITE_KING);
    expect(b.getPiece(algebraicToSquare('f1'))).toBe(WHITE_ROOK);
    expect(b.getPiece(algebraicToSquare('e1'))).toBe(EMPTY);
    expect(b.getPiece(algebraicToSquare('h1'))).toBe(EMPTY);
    expect(b.castling & CASTLE_WHITE_KING).toBe(0);
    expect(b.castling & CASTLE_WHITE_QUEEN).toBe(0);

    b.undoMove();
    expect(b.toFen()).toBe(fen);
  });

  test('en passant capture', () => {
    // White pawn on e5, black just played d7-d5
    const fen = 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3';
    const b = new Board(fen);
    const move: Move = {
      from: algebraicToSquare('e5'),
      to: algebraicToSquare('d6'),
      flag: MOVE_EN_PASSANT,
      piece: WHITE_PAWN,
      captured: BLACK_PAWN,
    };
    b.makeMove(move);
    expect(b.getPiece(algebraicToSquare('d6'))).toBe(WHITE_PAWN);
    expect(b.getPiece(algebraicToSquare('d5'))).toBe(EMPTY); // captured pawn removed
    expect(b.getPiece(algebraicToSquare('e5'))).toBe(EMPTY);

    b.undoMove();
    expect(b.toFen()).toBe(fen);
  });

  test('promotion', () => {
    const fen = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
    const b = new Board(fen);
    const move: Move = {
      from: algebraicToSquare('a7'),
      to: algebraicToSquare('a8'),
      flag: MOVE_PROMOTE_QUEEN,
      piece: WHITE_PAWN,
      captured: EMPTY,
    };
    b.makeMove(move);
    expect(b.getPiece(algebraicToSquare('a8'))).toBe(WHITE_QUEEN);
    expect(b.getPiece(algebraicToSquare('a7'))).toBe(EMPTY);

    b.undoMove();
    expect(b.toFen()).toBe(fen);
  });

  test('hash changes with moves', () => {
    const b = new Board();
    const h1 = b.hash;
    b.makeMove({
      from: algebraicToSquare('e2'),
      to: algebraicToSquare('e4'),
      flag: MOVE_DOUBLE_PAWN,
      piece: WHITE_PAWN,
      captured: EMPTY,
    });
    expect(b.hash).not.toBe(h1);
    b.undoMove();
    expect(b.hash).toBe(h1);
  });

  test('clone produces independent copy', () => {
    const b = new Board();
    const c = b.clone();
    c.makeMove({
      from: algebraicToSquare('e2'),
      to: algebraicToSquare('e4'),
      flag: MOVE_DOUBLE_PAWN,
      piece: WHITE_PAWN,
      captured: EMPTY,
    });
    expect(b.toFen()).toBe(STARTING_FEN);
    expect(c.toFen()).not.toBe(STARTING_FEN);
  });
});
