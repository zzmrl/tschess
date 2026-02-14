import {
  type Move,
  EMPTY, pieceType,
  isCapture, isPromotion, promotionPieceType,
  QUEEN, PAWN,
} from '../types.ts';
import { PIECE_VALUES } from '../constants.ts';

const MVV_LVA_SCORES: number[][] = [];
// MVV-LVA: Most Valuable Victim - Least Valuable Attacker
// Higher score = better capture to try first
for (let attacker = 0; attacker < 7; attacker++) {
  MVV_LVA_SCORES[attacker] = [];
  for (let victim = 0; victim < 7; victim++) {
    MVV_LVA_SCORES[attacker]![victim] = (PIECE_VALUES[victim] || 0) * 10 - (PIECE_VALUES[attacker] || 0);
  }
}

const MAX_KILLERS = 2;

export class MoveOrderer {
  // Killer moves: quiet moves that caused beta cutoffs, indexed by ply
  killers: Move[][] = [];
  // History heuristic: indexed by [piece][toSquare64]
  history: number[][] = [];

  constructor() {
    for (let i = 0; i < 128; i++) {
      this.killers[i] = [];
    }
    for (let p = 0; p < 15; p++) {
      this.history[p] = new Array(64).fill(0);
    }
  }

  addKiller(ply: number, move: Move): void {
    const killers = this.killers[ply]!;
    // Don't add duplicates
    if (killers.length > 0 && killers[0]!.from === move.from && killers[0]!.to === move.to) return;
    killers.unshift(move);
    if (killers.length > MAX_KILLERS) killers.pop();
  }

  addHistory(move: Move, depth: number): void {
    const sq64 = ((move.to >> 4) << 3) | (move.to & 7);
    this.history[move.piece]![sq64] += depth * depth;
  }

  scoreMove(move: Move, ply: number): number {
    // Captures: MVV-LVA scoring (high priority)
    if (isCapture(move.flag) && move.captured !== EMPTY) {
      const attackerType = pieceType(move.piece);
      const victimType = pieceType(move.captured);
      return 10000 + (MVV_LVA_SCORES[attackerType]?.[victimType] ?? 0);
    }

    // Promotions
    if (isPromotion(move.flag)) {
      return 9000 + (PIECE_VALUES[promotionPieceType(move.flag)] || 0);
    }

    // Killer moves
    const killers = this.killers[ply];
    if (killers) {
      for (let i = 0; i < killers.length; i++) {
        const k = killers[i]!;
        if (k.from === move.from && k.to === move.to) {
          return 8000 - i;
        }
      }
    }

    // History heuristic
    const sq64 = ((move.to >> 4) << 3) | (move.to & 7);
    return this.history[move.piece]?.[sq64] ?? 0;
  }

  orderMoves(moves: Move[], ply: number): Move[] {
    const scored = moves.map(m => ({ move: m, score: this.scoreMove(m, ply) }));
    scored.sort((a, b) => b.score - a.score);
    return scored.map(s => s.move);
  }

  clear(): void {
    for (let i = 0; i < 128; i++) {
      this.killers[i] = [];
    }
    for (let p = 0; p < 15; p++) {
      this.history[p] = new Array(64).fill(0);
    }
  }
}
