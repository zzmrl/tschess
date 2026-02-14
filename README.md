# tschess

A chess library and engine written in TypeScript. Includes full move generation, validation, FEN/SAN/PGN support, and an AI opponent with alpha-beta search. Ships with a playable browser UI.

## Install

```bash
bun install
```

## Usage

```ts
import { Game, ChessAI } from 'tschess';

const game = new Game();
game.move('e4');
game.move('e5');
game.move({ from: 'g1', to: 'f3' });

game.moves();    // ['Nc6', 'Nf6', 'd6', ...]
game.fen();      // current FEN string
game.pgn();      // PGN output
game.status();   // { isCheck, isCheckmate, isStalemate, isDraw, turn, ... }
game.history();  // ['e4', 'e5', 'Nf3']
game.undo();

const ai = new ChessAI({ depth: 5 });
const result = ai.findBestMove(game);
game.move({ from: result.bestMove.from, to: result.bestMove.to });
```

## Play in the Browser

```bash
bun run example/server.ts
```

Open http://localhost:3000 to play against the AI.

## Run Tests

```bash
bun test
```

94 tests across 7 suites covering board operations, move generation, perft validation, notation, game logic, and AI search.

## Architecture

- **0x88 board representation** — 128-element array with single-operation off-board detection
- **Piece encoding** — 4-bit `[color:1][type:3]`, extract with bitwise ops
- **Move generation** — pseudo-legal generation + make/undo legality filtering
- **AI** — iterative deepening, negamax with alpha-beta pruning, quiescence search, MVV-LVA move ordering, killer moves, history heuristic
- **Evaluation** — material + piece-square tables + bishop pair bonus
