import { test, expect, describe } from 'bun:test';
import { Game } from '../src/game.ts';

describe('Game', () => {
  test('new game starts at starting position', () => {
    const g = new Game();
    expect(g.fen()).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    expect(g.turn()).toBe('white');
  });

  test('move with SAN', () => {
    const g = new Game();
    const move = g.move('e4');
    expect(move).not.toBeNull();
    expect(g.fen()).toBe('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1');
  });

  test('move with MoveInput', () => {
    const g = new Game();
    const move = g.move({ from: 'e2', to: 'e4' });
    expect(move).not.toBeNull();
    expect(g.turn()).toBe('black');
  });

  test('invalid move returns null', () => {
    const g = new Game();
    expect(g.move('e5')).toBeNull(); // pawn can't go to e5 from start
    expect(g.move({ from: 'e2', to: 'e5' })).toBeNull();
  });

  test('undo', () => {
    const g = new Game();
    g.move('e4');
    g.undo();
    expect(g.fen()).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  });

  test('moves() returns SAN list', () => {
    const g = new Game();
    const moves = g.moves();
    expect(moves.length).toBe(20);
    expect(moves).toContain('e4');
    expect(moves).toContain('Nf3');
  });

  test('history', () => {
    const g = new Game();
    g.move('e4');
    g.move('e5');
    g.move('Nf3');
    expect(g.history()).toEqual(['e4', 'e5', 'Nf3']);
  });

  test('play Scholar\'s mate', () => {
    const g = new Game();
    g.move('e4');
    g.move('e5');
    g.move('Bc4');
    g.move('Nc6');
    g.move('Qh5');
    g.move('Nf6');
    const result = g.move('Qxf7');
    expect(result).not.toBeNull();
    expect(g.isGameOver()).toBe(true);
    const status = g.status();
    expect(status.isCheckmate).toBe(true);
    expect(status.turn).toBe('black');
  });

  test('pgn generation', () => {
    const g = new Game();
    g.setHeader('Event', 'Test');
    g.move('e4');
    g.move('e5');
    const pgn = g.pgn();
    expect(pgn).toContain('[Event "Test"]');
    expect(pgn).toContain('1. e4 e5');
  });

  test('loadPgn', () => {
    const pgn = `[Event "Test"]
[White "Alice"]
[Black "Bob"]
[Result "*"]

1. e4 e5 2. Nf3 Nc6 *`;
    const g = new Game();
    const ok = g.loadPgn(pgn);
    expect(ok).toBe(true);
    expect(g.history()).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
  });

  test('reset', () => {
    const g = new Game();
    g.move('e4');
    g.move('e5');
    g.reset();
    expect(g.fen()).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    expect(g.history()).toEqual([]);
  });

  test('custom starting position', () => {
    const fen = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1';
    const g = new Game(fen);
    expect(g.fen()).toBe(fen);
    const move = g.move('O-O');
    expect(move).not.toBeNull();
  });

  test('promotion with MoveInput', () => {
    const g = new Game('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    const move = g.move({ from: 'a7', to: 'a8', promotion: 'q' });
    expect(move).not.toBeNull();
    expect(g.fen()).toContain('Q');
  });

  test('isGameOver false for ongoing game', () => {
    const g = new Game();
    expect(g.isGameOver()).toBe(false);
  });

  test('movesVerbose', () => {
    const g = new Game();
    const moves = g.movesVerbose();
    expect(moves.length).toBe(20);
    const e4 = moves.find(m => m.san === 'e4');
    expect(e4).toBeDefined();
    expect(e4!.from).toBe('e2');
    expect(e4!.to).toBe('e4');
    expect(e4!.uci).toBe('e2e4');
  });
});
