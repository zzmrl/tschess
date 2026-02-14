import { Board } from '../board.ts';
import { generateLegalMoves } from '../movegen.ts';
import { evaluate } from './evaluate.ts';
import { MoveOrderer } from './ordering.ts';
import { type Move, isCapture } from '../types.ts';

const INFINITY = 100000;
const MATE_SCORE = 50000;

export interface SearchResult {
  bestMove: Move | null;
  score: number;
  depth: number;
  nodes: number;
}

export class Searcher {
  nodes = 0;
  orderer: MoveOrderer;
  private aborted = false;
  private maxTime = 0;
  private startTime = 0;

  constructor() {
    this.orderer = new MoveOrderer();
  }

  search(board: Board, maxDepth: number, maxTimeMs = 10000): SearchResult {
    this.nodes = 0;
    this.aborted = false;
    this.maxTime = maxTimeMs;
    this.startTime = Date.now();
    this.orderer.clear();

    let bestResult: SearchResult = { bestMove: null, score: 0, depth: 0, nodes: 0 };

    // Iterative deepening
    for (let depth = 1; depth <= maxDepth; depth++) {
      const result = this.searchRoot(board, depth);
      if (this.aborted && depth > 1) break;
      bestResult = result;
      bestResult.depth = depth;

      // If we found a mate, no need to search deeper
      if (Math.abs(result.score) >= MATE_SCORE - 100) break;
    }

    bestResult.nodes = this.nodes;
    return bestResult;
  }

  private searchRoot(board: Board, depth: number): SearchResult {
    const moves = generateLegalMoves(board);
    if (moves.length === 0) {
      return {
        bestMove: null,
        score: board.isInCheck() ? -MATE_SCORE : 0,
        depth,
        nodes: this.nodes,
      };
    }

    const ordered = this.orderer.orderMoves(moves, 0);
    let bestMove = ordered[0]!;
    let bestScore = -INFINITY;

    for (const move of ordered) {
      board.makeMove(move);
      this.nodes++;
      const score = -this.negamax(board, depth - 1, -INFINITY, -bestScore, 1);
      board.undoMove();

      if (this.aborted) break;

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return { bestMove, score: bestScore, depth, nodes: this.nodes };
  }

  private negamax(board: Board, depth: number, alpha: number, beta: number, ply: number): number {
    // Time check every 4096 nodes
    if ((this.nodes & 4095) === 0 && Date.now() - this.startTime >= this.maxTime) {
      this.aborted = true;
      return 0;
    }

    if (depth <= 0) {
      return this.quiescence(board, alpha, beta, ply);
    }

    const moves = generateLegalMoves(board);
    if (moves.length === 0) {
      return board.isInCheck() ? -(MATE_SCORE - ply) : 0;
    }

    const ordered = this.orderer.orderMoves(moves, ply);

    for (const move of ordered) {
      board.makeMove(move);
      this.nodes++;
      const score = -this.negamax(board, depth - 1, -beta, -alpha, ply + 1);
      board.undoMove();

      if (this.aborted) return 0;

      if (score >= beta) {
        // Beta cutoff - store killer and history
        if (!isCapture(move.flag)) {
          this.orderer.addKiller(ply, move);
          this.orderer.addHistory(move, depth);
        }
        return beta;
      }
      if (score > alpha) {
        alpha = score;
      }
    }

    return alpha;
  }

  private quiescence(board: Board, alpha: number, beta: number, ply: number): number {
    const standPat = evaluate(board) * (board.turn === 0 ? 1 : -1);

    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;

    const moves = generateLegalMoves(board, true); // captures only
    const ordered = this.orderer.orderMoves(moves, ply);

    for (const move of ordered) {
      board.makeMove(move);
      this.nodes++;
      const score = -this.quiescence(board, -beta, -alpha, ply + 1);
      board.undoMove();

      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }

    return alpha;
  }
}
