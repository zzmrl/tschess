import React from 'react';

interface GameControlsProps {
  onUndo: () => void;
  onReset: () => void;
  onToggleAI: () => void;
  vsAI: boolean;
  disabled: boolean;
  canUndo: boolean;
}

export function GameControls({ onUndo, onReset, onToggleAI, vsAI, disabled, canUndo }: GameControlsProps) {
  return (
    <div className="controls">
      <button onClick={onUndo} disabled={disabled || !canUndo}>Undo</button>
      <button onClick={onReset} disabled={disabled}>New Game</button>
      <button onClick={onToggleAI}>{vsAI ? 'vs AI' : 'vs Human'}</button>
    </div>
  );
}
