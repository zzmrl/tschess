import React from 'react';

interface StatusBarProps {
  status: {
    isCheck: boolean;
    isCheckmate: boolean;
    isStalemate: boolean;
    isDraw: boolean;
    drawReason?: string;
    turn: string;
  };
  thinking: boolean;
}

export function StatusBar({ status, thinking }: StatusBarProps) {
  let message = '';
  let className = 'status-bar';

  if (status.isCheckmate) {
    const winner = status.turn === 'white' ? 'Black' : 'White';
    message = `Checkmate! ${winner} wins.`;
    className += ' gameover';
  } else if (status.isStalemate) {
    message = 'Stalemate - Draw.';
    className += ' gameover';
  } else if (status.isDraw) {
    const reasons: Record<string, string> = {
      'fifty-move': '50-move rule',
      'threefold': 'threefold repetition',
      'insufficient': 'insufficient material',
    };
    message = `Draw by ${reasons[status.drawReason || ''] || status.drawReason || 'agreement'}.`;
    className += ' gameover';
  } else if (status.isCheck) {
    message = `${status.turn === 'white' ? 'White' : 'Black'} is in check!`;
    className += ' check';
  } else {
    message = `${status.turn === 'white' ? 'White' : 'Black'} to move`;
  }

  if (thinking) {
    message += ' — AI thinking';
  }

  return (
    <div className={className}>
      {message}
      {thinking && <span className="thinking" />}
    </div>
  );
}
