import { Game } from '../game.ts';
import { Board } from '../board.ts';
import { Searcher } from './search.ts';
import type { AIResult, Move } from '../types.ts';

export interface ChessAIOptions {
  depth?: number;
  maxTime?: number; // milliseconds
}

export class ChessAI {
  private depth: number;
  private maxTime: number;
  private searcher: Searcher;

  constructor(options: ChessAIOptions = {}) {
    this.depth = options.depth ?? 4;
    this.maxTime = options.maxTime ?? 10000;
    this.searcher = new Searcher();
  }

  findBestMove(game: Game): AIResult {
    const start = Date.now();
    const result = this.searcher.search(game.board, this.depth, this.maxTime);
    const time = Date.now() - start;

    return {
      bestMove: result.bestMove!,
      score: result.score,
      depth: result.depth,
      nodes: result.nodes,
      time,
    };
  }

  findBestMoveFromBoard(board: Board): AIResult {
    const start = Date.now();
    const result = this.searcher.search(board, this.depth, this.maxTime);
    const time = Date.now() - start;

    return {
      bestMove: result.bestMove!,
      score: result.score,
      depth: result.depth,
      nodes: result.nodes,
      time,
    };
  }
}
