import index from './index.html';
import { Game } from '../src/game.ts';
import { ChessAI } from '../src/ai/ai.ts';
import { squareToAlgebraic, isPromotion, promotionPieceType, KNIGHT, BISHOP, ROOK, QUEEN } from '../src/types.ts';
import { moveToSan, moveToUci } from '../src/notation.ts';

let game = new Game();
const ai = new ChessAI({ depth: 4, maxTime: 5000 });

Bun.serve({
  port: 3000,
  routes: {
    '/': index,

    '/api/state': {
      GET: () => {
        return Response.json({
          fen: game.fen(),
          turn: game.turn(),
          status: game.status(),
          history: game.history(),
          moves: game.movesVerbose().map(m => ({
            san: m.san,
            uci: m.uci,
            from: m.from,
            to: m.to,
          })),
        });
      },
    },

    '/api/move': {
      POST: async (req) => {
        const body = await req.json() as { from: string; to: string; promotion?: string };
        const result = game.move({
          from: body.from,
          to: body.to,
          promotion: (body.promotion || undefined) as 'q' | 'r' | 'b' | 'n' | undefined,
        });
        if (!result) {
          return Response.json({ error: 'Invalid move' }, { status: 400 });
        }
        return Response.json({
          fen: game.fen(),
          turn: game.turn(),
          status: game.status(),
          history: game.history(),
          san: game.history().at(-1),
          moves: game.movesVerbose().map(m => ({
            san: m.san,
            uci: m.uci,
            from: m.from,
            to: m.to,
          })),
        });
      },
    },

    '/api/ai-move': {
      POST: async () => {
        if (game.isGameOver()) {
          return Response.json({ error: 'Game is over' }, { status: 400 });
        }
        const result = ai.findBestMove(game);
        if (!result.bestMove) {
          return Response.json({ error: 'No move found' }, { status: 400 });
        }
        const san = moveToSan(game.board, result.bestMove);
        let promo: 'q' | 'r' | 'b' | 'n' | undefined;
        if (isPromotion(result.bestMove.flag)) {
          const pt = promotionPieceType(result.bestMove.flag);
          promo = ({ [QUEEN]: 'q', [ROOK]: 'r', [BISHOP]: 'b', [KNIGHT]: 'n' } as const)[pt] as 'q' | 'r' | 'b' | 'n';
        }
        game.move({
          from: squareToAlgebraic(result.bestMove.from),
          to: squareToAlgebraic(result.bestMove.to),
          promotion: promo,
        });
        return Response.json({
          fen: game.fen(),
          turn: game.turn(),
          status: game.status(),
          history: game.history(),
          san,
          aiInfo: {
            score: result.score,
            depth: result.depth,
            nodes: result.nodes,
            time: result.time,
          },
          moves: game.movesVerbose().map(m => ({
            san: m.san,
            uci: m.uci,
            from: m.from,
            to: m.to,
          })),
        });
      },
    },

    '/api/undo': {
      POST: () => {
        game.undo();
        // Undo AI move too if playing vs AI
        game.undo();
        return Response.json({
          fen: game.fen(),
          turn: game.turn(),
          status: game.status(),
          history: game.history(),
          moves: game.movesVerbose().map(m => ({
            san: m.san,
            uci: m.uci,
            from: m.from,
            to: m.to,
          })),
        });
      },
    },

    '/api/reset': {
      POST: () => {
        game = new Game();
        return Response.json({
          fen: game.fen(),
          turn: game.turn(),
          status: game.status(),
          history: game.history(),
          moves: game.movesVerbose().map(m => ({
            san: m.san,
            uci: m.uci,
            from: m.from,
            to: m.to,
          })),
        });
      },
    },
  },

  development: {
    hmr: true,
    console: true,
  },
});

console.log('tschess server running at http://localhost:3000');
