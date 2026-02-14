import { useState, useCallback, useRef } from 'react';

interface MoveInfo {
  san: string;
  uci: string;
  from: string;
  to: string;
}

interface GameStatus {
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  drawReason?: string;
  turn: string;
  fen: string;
  moveNumber: number;
}

interface AIInfo {
  score: number;
  depth: number;
  nodes: number;
  time: number;
}

interface GameState {
  fen: string;
  turn: string;
  status: GameStatus;
  history: string[];
  moves: MoveInfo[];
  aiInfo?: AIInfo;
}

const INITIAL_STATE: GameState = {
  fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  turn: 'white',
  status: {
    isCheck: false,
    isCheckmate: false,
    isStalemate: false,
    isDraw: false,
    turn: 'white',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    moveNumber: 1,
  },
  history: [],
  moves: [],
};

export function useChessGame() {
  const [state, setState] = useState<GameState>(INITIAL_STATE);
  const [thinking, setThinking] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [vsAI, setVsAI] = useState(true);
  const initialized = useRef(false);

  const fetchState = useCallback(async () => {
    const res = await fetch('/api/state');
    const data = await res.json() as GameState;
    setState(data);
    return data;
  }, []);

  const init = useCallback(async () => {
    if (initialized.current) return;
    initialized.current = true;
    await fetchState();
  }, [fetchState]);

  const makeMove = useCallback(async (from: string, to: string, promotion?: string) => {
    const res = await fetch('/api/move', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, promotion }),
    });
    if (!res.ok) return false;
    const data = await res.json() as GameState;
    setState(data);
    setLastMove({ from, to });

    // If playing vs AI and game not over, request AI move
    if (vsAI && !data.status.isCheckmate && !data.status.isDraw && !data.status.isStalemate) {
      setThinking(true);
      try {
        const aiRes = await fetch('/api/ai-move', { method: 'POST' });
        if (aiRes.ok) {
          const aiData = await aiRes.json() as GameState;
          setState(aiData);
          // Extract AI's last move from history
          if (aiData.history.length > 0) {
            setLastMove(null); // Clear last move highlight for now
          }
        }
      } finally {
        setThinking(false);
      }
    }
    return true;
  }, [vsAI]);

  const undo = useCallback(async () => {
    const res = await fetch('/api/undo', { method: 'POST' });
    const data = await res.json() as GameState;
    setState(data);
    setLastMove(null);
  }, []);

  const reset = useCallback(async () => {
    const res = await fetch('/api/reset', { method: 'POST' });
    const data = await res.json() as GameState;
    setState(data);
    setLastMove(null);
    initialized.current = true;
  }, []);

  const toggleAI = useCallback(() => {
    setVsAI(v => !v);
  }, []);

  return {
    state,
    thinking,
    lastMove,
    vsAI,
    init,
    makeMove,
    undo,
    reset,
    toggleAI,
  };
}
