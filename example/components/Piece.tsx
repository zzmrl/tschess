import React from 'react';

const PIECE_UNICODE: Record<string, string> = {
  'P': '\u2659', 'N': '\u2658', 'B': '\u2657', 'R': '\u2656', 'Q': '\u2655', 'K': '\u2654',
  'p': '\u265F', 'n': '\u265E', 'b': '\u265D', 'r': '\u265C', 'q': '\u265B', 'k': '\u265A',
};

interface PieceProps {
  piece: string;
}

export function PieceDisplay({ piece }: PieceProps) {
  const unicode = PIECE_UNICODE[piece];
  if (!unicode) return null;
  return <span className="piece">{unicode}</span>;
}
