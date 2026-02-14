import { Board } from './board.ts';
import { generateLegalMoves } from './movegen.ts';
import { moveToSan, sanToMove, moveToUci, uciToMove, gameToPgn, parsePgn } from './notation.ts';
import { getGameStatus } from './validation.ts';
import {
  type Move, type MoveInput, type GameStatus,
  WHITE, algebraicToSquare, squareToAlgebraic,
  isPromotion, promotionPieceType,
  KNIGHT, BISHOP, ROOK, QUEEN,
  MOVE_PROMOTE_QUEEN, MOVE_PROMOTE_ROOK, MOVE_PROMOTE_BISHOP, MOVE_PROMOTE_KNIGHT,
  MOVE_PROMOTE_CAPTURE_QUEEN, MOVE_PROMOTE_CAPTURE_ROOK, MOVE_PROMOTE_CAPTURE_BISHOP, MOVE_PROMOTE_CAPTURE_KNIGHT,
} from './types.ts';
import { STARTING_FEN } from './constants.ts';

export class Game {
  board: Board;
  private sanHistory: string[] = [];
  private headers: Record<string, string> = {};

  constructor(fen?: string) {
    this.board = new Board(fen);
    this.headers = {
      Event: '?',
      Site: '?',
      Date: new Date().toISOString().split('T')[0]!,
      Round: '?',
      White: '?',
      Black: '?',
      Result: '*',
    };
  }

  move(input: string | MoveInput): Move | null {
    let move: Move | null = null;

    if (typeof input === 'string') {
      // Try SAN first, then UCI
      move = sanToMove(this.board, input) || uciToMove(this.board, input);
    } else {
      const from = algebraicToSquare(input.from);
      const to = algebraicToSquare(input.to);
      const legalMoves = generateLegalMoves(this.board);
      move = legalMoves.find(m => {
        if (m.from !== from || m.to !== to) return false;
        if (input.promotion) {
          if (!isPromotion(m.flag)) return false;
          const promoMap: Record<string, number> = { q: QUEEN, r: ROOK, b: BISHOP, n: KNIGHT };
          return promotionPieceType(m.flag) === promoMap[input.promotion];
        }
        // Default to queen promotion if not specified
        return !isPromotion(m.flag) || promotionPieceType(m.flag) === QUEEN;
      }) || null;
    }

    if (!move) return null;

    const san = moveToSan(this.board, move);
    this.board.makeMove(move);
    this.sanHistory.push(san);
    return move;
  }

  undo(): Move | null {
    const move = this.board.undoMove();
    if (move) {
      this.sanHistory.pop();
    }
    return move;
  }

  moves(): string[] {
    return generateLegalMoves(this.board).map(m => moveToSan(this.board, m));
  }

  movesVerbose(): { san: string; uci: string; from: string; to: string; move: Move }[] {
    return generateLegalMoves(this.board).map(m => ({
      san: moveToSan(this.board, m),
      uci: moveToUci(m),
      from: squareToAlgebraic(m.from),
      to: squareToAlgebraic(m.to),
      move: m,
    }));
  }

  status(): GameStatus {
    return getGameStatus(this.board);
  }

  fen(): string {
    return this.board.toFen();
  }

  pgn(): string {
    const status = this.status();
    let result = '*';
    if (status.isCheckmate) {
      result = status.turn === 'white' ? '0-1' : '1-0';
    } else if (status.isDraw) {
      result = '1/2-1/2';
    }
    this.headers['Result'] = result;
    return gameToPgn(this.headers, this.sanHistory, result);
  }

  setHeader(key: string, value: string): void {
    this.headers[key] = value;
  }

  history(): string[] {
    return [...this.sanHistory];
  }

  isGameOver(): boolean {
    const status = this.status();
    return status.isCheckmate || status.isDraw;
  }

  reset(fen?: string): void {
    this.board = new Board(fen);
    this.sanHistory = [];
    this.headers['Result'] = '*';
  }

  turn(): 'white' | 'black' {
    return this.board.turn === WHITE ? 'white' : 'black';
  }

  loadPgn(pgn: string): boolean {
    const data = parsePgn(pgn);
    this.reset();
    Object.assign(this.headers, data.headers);
    for (const san of data.moves) {
      if (!this.move(san)) return false;
    }
    return true;
  }
}
