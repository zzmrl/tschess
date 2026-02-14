import React, { useState, useCallback } from 'react';
import { PieceDisplay } from './Piece.tsx';
import { PromotionDialog } from './PromotionDialog.tsx';

interface ChessBoardProps {
  fen: string;
  legalMoves: { from: string; to: string }[];
  lastMove: { from: string; to: string } | null;
  isCheck: boolean;
  turn: string;
  disabled: boolean;
  onMove: (from: string, to: string, promotion?: string) => void;
}

function parseFenPosition(fen: string): (string | null)[][] {
  const ranks = fen.split(' ')[0]!.split('/');
  const board: (string | null)[][] = [];
  for (let r = 0; r < 8; r++) {
    board[r] = [];
    let file = 0;
    for (const ch of ranks[r]!) {
      if (ch >= '1' && ch <= '8') {
        for (let j = 0; j < parseInt(ch); j++) {
          board[r]![file++] = null;
        }
      } else {
        board[r]![file++] = ch;
      }
    }
  }
  return board;
}

function squareName(rank: number, file: number): string {
  return String.fromCharCode(97 + file) + (8 - rank);
}

export function ChessBoard({ fen, legalMoves, lastMove, isCheck, turn, disabled, onMove }: ChessBoardProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [promotion, setPromotion] = useState<{ from: string; to: string } | null>(null);

  const board = parseFenPosition(fen);

  const selectedMoves = selected
    ? legalMoves.filter(m => m.from === selected).map(m => m.to)
    : [];

  // Find king square for check highlight
  const kingChar = turn === 'white' ? 'K' : 'k';
  let kingSquare = '';
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      if (board[r]![f] === kingChar) {
        kingSquare = squareName(r, f);
      }
    }
  }

  const handleClick = useCallback((sq: string) => {
    if (disabled) return;

    if (selected) {
      if (selectedMoves.includes(sq)) {
        // Check if this is a promotion move
        const piece = getPieceAt(board, selected);
        const isPromo = (piece === 'P' && sq[1] === '8') || (piece === 'p' && sq[1] === '1');
        if (isPromo) {
          setPromotion({ from: selected, to: sq });
          setSelected(null);
          return;
        }
        onMove(selected, sq);
        setSelected(null);
      } else {
        // Select a different piece or deselect
        const piece = getPieceAt(board, sq);
        if (piece && isOwnPiece(piece, turn)) {
          setSelected(sq);
        } else {
          setSelected(null);
        }
      }
    } else {
      const piece = getPieceAt(board, sq);
      if (piece && isOwnPiece(piece, turn)) {
        setSelected(sq);
      }
    }
  }, [selected, selectedMoves, disabled, board, turn, onMove]);

  const handlePromotion = useCallback((piece: string) => {
    if (promotion) {
      onMove(promotion.from, promotion.to, piece);
      setPromotion(null);
    }
  }, [promotion, onMove]);

  return (
    <div className="board-container">
      <div className="board">
        {board.map((rank, r) =>
          rank.map((piece, f) => {
            const sq = squareName(r, f);
            const isLight = (r + f) % 2 === 0;
            const isSelected = sq === selected;
            const isLegalTarget = selectedMoves.includes(sq);
            const isLastMove = lastMove && (sq === lastMove.from || sq === lastMove.to);
            const isKingInCheck = isCheck && sq === kingSquare;

            let className = `square ${isLight ? 'light' : 'dark'}`;
            if (isSelected) className += ' selected';
            if (isLegalTarget) className += ' legal-target';
            if (isLegalTarget && piece) className += ' has-piece';
            if (isLastMove) className += ' last-move';
            if (isKingInCheck) className += ' in-check';

            return (
              <div key={sq} className={className} onClick={() => handleClick(sq)}>
                {piece && <PieceDisplay piece={piece} />}
              </div>
            );
          })
        )}
      </div>
      {promotion && (
        <PromotionDialog
          color={turn}
          onSelect={handlePromotion}
          onCancel={() => setPromotion(null)}
        />
      )}
    </div>
  );
}

function getPieceAt(board: (string | null)[][], sq: string): string | null {
  const file = sq.charCodeAt(0) - 97;
  const rank = 8 - parseInt(sq[1]!);
  return board[rank]?.[file] ?? null;
}

function isOwnPiece(piece: string, turn: string): boolean {
  if (turn === 'white') return piece === piece.toUpperCase();
  return piece === piece.toLowerCase();
}
