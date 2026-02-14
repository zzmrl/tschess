import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { useChessGame } from './hooks/useChessGame.ts';
import { ChessBoard } from './components/ChessBoard.tsx';
import { GameControls } from './components/GameControls.tsx';
import { MoveHistory } from './components/MoveHistory.tsx';
import { StatusBar } from './components/StatusBar.tsx';

function App() {
  const { state, thinking, lastMove, vsAI, init, makeMove, undo, reset, toggleAI } = useChessGame();

  useEffect(() => {
    init();
  }, [init]);

  const isGameOver = state.status.isCheckmate || state.status.isDraw || state.status.isStalemate;

  return (
    <div className="app">
      <h1>tschess</h1>
      <StatusBar status={state.status} thinking={thinking} />
      <div className="main-layout">
        <ChessBoard
          fen={state.fen}
          legalMoves={state.moves}
          lastMove={lastMove}
          isCheck={state.status.isCheck}
          turn={state.turn}
          disabled={thinking || isGameOver}
          onMove={makeMove}
        />
        <div className="sidebar">
          <GameControls
            onUndo={undo}
            onReset={reset}
            onToggleAI={toggleAI}
            vsAI={vsAI}
            disabled={thinking}
            canUndo={state.history.length > 0}
          />
          <MoveHistory moves={state.history} />
        </div>
      </div>
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
