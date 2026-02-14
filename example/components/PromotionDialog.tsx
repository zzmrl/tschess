import React from 'react';

const WHITE_PIECES = [
  { char: '\u2655', value: 'q' },
  { char: '\u2656', value: 'r' },
  { char: '\u2657', value: 'b' },
  { char: '\u2658', value: 'n' },
];

const BLACK_PIECES = [
  { char: '\u265B', value: 'q' },
  { char: '\u265C', value: 'r' },
  { char: '\u265D', value: 'b' },
  { char: '\u265E', value: 'n' },
];

interface PromotionDialogProps {
  color: string;
  onSelect: (piece: string) => void;
  onCancel: () => void;
}

export function PromotionDialog({ color, onSelect, onCancel }: PromotionDialogProps) {
  const pieces = color === 'white' ? WHITE_PIECES : BLACK_PIECES;

  return (
    <div className="promotion-overlay" onClick={onCancel}>
      <div className="promotion-dialog" onClick={e => e.stopPropagation()}>
        {pieces.map(p => (
          <button key={p.value} onClick={() => onSelect(p.value)}>
            {p.char}
          </button>
        ))}
      </div>
    </div>
  );
}
