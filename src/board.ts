import {
  type Color, type Piece, type Square88, type Move, type CastlingRights, type BoardState, type PieceType,
  WHITE, BLACK, EMPTY, KING, PAWN, KNIGHT, BISHOP, ROOK, QUEEN,
  pieceColor, pieceType, makePiece, isValidSquare, makeSquare, squareFile, squareRank,
  MOVE_NORMAL, MOVE_CAPTURE, MOVE_DOUBLE_PAWN, MOVE_EN_PASSANT,
  MOVE_CASTLE_KING, MOVE_CASTLE_QUEEN,
  MOVE_PROMOTE_KNIGHT, MOVE_PROMOTE_BISHOP, MOVE_PROMOTE_ROOK, MOVE_PROMOTE_QUEEN,
  MOVE_PROMOTE_CAPTURE_KNIGHT, MOVE_PROMOTE_CAPTURE_BISHOP, MOVE_PROMOTE_CAPTURE_ROOK, MOVE_PROMOTE_CAPTURE_QUEEN,
  isPromotion, promotionPieceType,
  CASTLE_WHITE_KING, CASTLE_WHITE_QUEEN, CASTLE_BLACK_KING, CASTLE_BLACK_QUEEN, CASTLE_ALL,
} from './types.ts';
import {
  STARTING_FEN, FEN_PIECE_MAP, PIECE_TO_FEN,
  KNIGHT_OFFSETS, BISHOP_OFFSETS, ROOK_OFFSETS, KING_OFFSETS,
  ZOBRIST, squareTo64,
  CASTLE_CONFIG, CASTLE_EMPTY, CASTLE_SAFE,
} from './constants.ts';

export class Board {
  squares: Uint8Array; // 128-element 0x88 board
  turn: Color = WHITE;
  castling: CastlingRights = CASTLE_ALL;
  enPassant: Square88 | -1 = -1;
  halfMoveClock = 0;
  fullMoveNumber = 1;
  hash = 0;

  // King positions for fast lookup
  kings: [Square88, Square88] = [0x04, 0x74]; // [white, black]

  // Move history for undo
  history: BoardState[] = [];

  // Piece lists for fast iteration
  pieceList: Square88[][] = []; // pieceList[piece] = [sq1, sq2, ...]

  constructor(fen?: string) {
    this.squares = new Uint8Array(128);
    for (let i = 0; i < 15; i++) {
      this.pieceList[i] = [];
    }
    this.loadFen(fen || STARTING_FEN);
  }

  loadFen(fen: string): void {
    this.squares.fill(EMPTY);
    for (let i = 0; i < 15; i++) {
      this.pieceList[i] = [];
    }

    const parts = fen.split(' ');
    const ranks = parts[0]!.split('/');

    // Parse piece placement (FEN ranks go from 8 to 1)
    for (let rank = 7; rank >= 0; rank--) {
      let file = 0;
      const rankStr = ranks[7 - rank]!;
      for (let i = 0; i < rankStr.length; i++) {
        const ch = rankStr[i]!;
        if (ch >= '1' && ch <= '8') {
          file += parseInt(ch);
        } else {
          const piece = FEN_PIECE_MAP[ch];
          if (piece !== undefined) {
            const sq = makeSquare(rank, file);
            this.squares[sq] = piece;
            this.pieceList[piece]!.push(sq);
            if (pieceType(piece) === KING) {
              this.kings[pieceColor(piece)] = sq;
            }
          }
          file++;
        }
      }
    }

    // Turn
    this.turn = parts[1] === 'b' ? BLACK : WHITE;

    // Castling
    this.castling = 0;
    const castleStr = parts[2] || '-';
    if (castleStr.includes('K')) this.castling |= CASTLE_WHITE_KING;
    if (castleStr.includes('Q')) this.castling |= CASTLE_WHITE_QUEEN;
    if (castleStr.includes('k')) this.castling |= CASTLE_BLACK_KING;
    if (castleStr.includes('q')) this.castling |= CASTLE_BLACK_QUEEN;

    // En passant
    const epStr = parts[3] || '-';
    this.enPassant = epStr === '-' ? -1 : (((epStr.charCodeAt(1)! - 49) << 4) | (epStr.charCodeAt(0)! - 97));

    // Clocks
    this.halfMoveClock = parseInt(parts[4] || '0');
    this.fullMoveNumber = parseInt(parts[5] || '1');

    this.hash = this.computeHash();
    this.history = [];
  }

  toFen(): string {
    let fen = '';
    for (let rank = 7; rank >= 0; rank--) {
      let empty = 0;
      for (let file = 0; file < 8; file++) {
        const sq = makeSquare(rank, file);
        const piece = this.squares[sq]!;
        if (piece === EMPTY) {
          empty++;
        } else {
          if (empty > 0) {
            fen += empty;
            empty = 0;
          }
          fen += PIECE_TO_FEN[piece];
        }
      }
      if (empty > 0) fen += empty;
      if (rank > 0) fen += '/';
    }

    fen += this.turn === WHITE ? ' w' : ' b';

    let castleStr = '';
    if (this.castling & CASTLE_WHITE_KING) castleStr += 'K';
    if (this.castling & CASTLE_WHITE_QUEEN) castleStr += 'Q';
    if (this.castling & CASTLE_BLACK_KING) castleStr += 'k';
    if (this.castling & CASTLE_BLACK_QUEEN) castleStr += 'q';
    fen += ' ' + (castleStr || '-');

    if (this.enPassant === -1) {
      fen += ' -';
    } else {
      fen += ' ' + String.fromCharCode(97 + squareFile(this.enPassant)) + String.fromCharCode(49 + squareRank(this.enPassant));
    }

    fen += ' ' + this.halfMoveClock;
    fen += ' ' + this.fullMoveNumber;

    return fen;
  }

  private computeHash(): number {
    let h = 0;
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const sq = makeSquare(rank, file);
        const piece = this.squares[sq]!;
        if (piece !== EMPTY) {
          h ^= ZOBRIST.pieces[piece]![squareTo64(sq)]!;
        }
      }
    }
    h ^= ZOBRIST.castling[this.castling]!;
    if (this.enPassant !== -1) {
      h ^= ZOBRIST.enPassant[squareFile(this.enPassant)]!;
    }
    if (this.turn === BLACK) {
      h ^= ZOBRIST.side;
    }
    return h >>> 0;
  }

  getPiece(sq: Square88): Piece {
    return this.squares[sq]!;
  }

  makeMove(move: Move): void {
    const state: BoardState = {
      castling: this.castling,
      enPassant: this.enPassant,
      halfMoveClock: this.halfMoveClock,
      hash: this.hash,
      captured: move.captured,
      move,
    };
    this.history.push(state);

    const { from, to, flag, piece } = move;
    const us = this.turn;
    const them = 1 - us as Color;
    const pt = pieceType(piece);

    // Update hash: remove piece from origin
    this.hash ^= ZOBRIST.pieces[piece]![squareTo64(from)]!;

    // Remove castling hash
    this.hash ^= ZOBRIST.castling[this.castling]!;

    // Remove en passant hash
    if (this.enPassant !== -1) {
      this.hash ^= ZOBRIST.enPassant[squareFile(this.enPassant)]!;
    }

    // Handle captures
    if (move.captured !== EMPTY) {
      let capturedSq = to;
      if (flag === MOVE_EN_PASSANT) {
        capturedSq = us === WHITE ? to - 16 : to + 16;
        this.squares[capturedSq] = EMPTY;
      }
      // Remove captured piece from hash and piece list
      this.hash ^= ZOBRIST.pieces[move.captured]![squareTo64(capturedSq)]!;
      this.removePiece(move.captured, capturedSq);
    }

    // Move the piece
    this.squares[from] = EMPTY;
    this.removePiece(piece, from);

    // Handle promotion
    let placedPiece = piece;
    if (isPromotion(flag)) {
      placedPiece = makePiece(us, promotionPieceType(flag));
    }

    this.squares[to] = placedPiece;
    this.addPiece(placedPiece, to);
    this.hash ^= ZOBRIST.pieces[placedPiece]![squareTo64(to)]!;

    // Update king position
    if (pt === KING) {
      this.kings[us] = to;

      // Handle castling
      if (flag === MOVE_CASTLE_KING || flag === MOVE_CASTLE_QUEEN) {
        const config = flag === MOVE_CASTLE_KING
          ? (us === WHITE ? CASTLE_CONFIG.whiteKingSide : CASTLE_CONFIG.blackKingSide)
          : (us === WHITE ? CASTLE_CONFIG.whiteQueenSide : CASTLE_CONFIG.blackQueenSide);
        const rook = makePiece(us, ROOK);
        this.squares[config.rookFrom] = EMPTY;
        this.squares[config.rookTo] = rook;
        this.hash ^= ZOBRIST.pieces[rook]![squareTo64(config.rookFrom)]!;
        this.hash ^= ZOBRIST.pieces[rook]![squareTo64(config.rookTo)]!;
        this.removePiece(rook, config.rookFrom);
        this.addPiece(rook, config.rookTo);
      }
    }

    // Update en passant
    this.enPassant = -1;
    if (flag === MOVE_DOUBLE_PAWN) {
      this.enPassant = us === WHITE ? from + 16 : from - 16;
      this.hash ^= ZOBRIST.enPassant[squareFile(this.enPassant)]!;
    }

    // Update castling rights
    // If king moves, lose both castling rights
    if (pt === KING) {
      if (us === WHITE) {
        this.castling &= ~(CASTLE_WHITE_KING | CASTLE_WHITE_QUEEN);
      } else {
        this.castling &= ~(CASTLE_BLACK_KING | CASTLE_BLACK_QUEEN);
      }
    }
    // If rook moves from its starting square, lose that castling right
    if (from === 0x00 || to === 0x00) this.castling &= ~CASTLE_WHITE_QUEEN;
    if (from === 0x07 || to === 0x07) this.castling &= ~CASTLE_WHITE_KING;
    if (from === 0x70 || to === 0x70) this.castling &= ~CASTLE_BLACK_QUEEN;
    if (from === 0x77 || to === 0x77) this.castling &= ~CASTLE_BLACK_KING;

    // Re-add castling hash
    this.hash ^= ZOBRIST.castling[this.castling]!;

    // Update clocks
    if (pt === PAWN || move.captured !== EMPTY) {
      this.halfMoveClock = 0;
    } else {
      this.halfMoveClock++;
    }
    if (us === BLACK) {
      this.fullMoveNumber++;
    }

    // Switch side
    this.turn = them;
    this.hash ^= ZOBRIST.side;
    this.hash >>>= 0;
  }

  undoMove(): Move | null {
    const state = this.history.pop();
    if (!state) return null;

    const { move, castling, enPassant, halfMoveClock, hash } = state;
    const { from, to, flag, piece } = move;
    const us = 1 - this.turn as Color; // it was `us`'s turn when the move was made
    const pt = pieceType(piece);

    // Switch side back
    this.turn = us;

    // Remove the piece from destination
    const placedPiece = this.squares[to]!;
    this.squares[to] = EMPTY;
    this.removePiece(placedPiece, to);

    // Put original piece back
    this.squares[from] = piece;
    this.addPiece(piece, from);

    // Update king position
    if (pt === KING) {
      this.kings[us] = from;

      // Undo castling rook move
      if (flag === MOVE_CASTLE_KING || flag === MOVE_CASTLE_QUEEN) {
        const config = flag === MOVE_CASTLE_KING
          ? (us === WHITE ? CASTLE_CONFIG.whiteKingSide : CASTLE_CONFIG.blackKingSide)
          : (us === WHITE ? CASTLE_CONFIG.whiteQueenSide : CASTLE_CONFIG.blackQueenSide);
        const rook = makePiece(us, ROOK);
        this.squares[config.rookTo] = EMPTY;
        this.squares[config.rookFrom] = rook;
        this.removePiece(rook, config.rookTo);
        this.addPiece(rook, config.rookFrom);
      }
    }

    // Restore captured piece
    if (move.captured !== EMPTY) {
      let capturedSq = to;
      if (flag === MOVE_EN_PASSANT) {
        capturedSq = us === WHITE ? to - 16 : to + 16;
      }
      this.squares[capturedSq] = move.captured;
      this.addPiece(move.captured, capturedSq);
    }

    // Restore state
    this.castling = castling;
    this.enPassant = enPassant;
    this.halfMoveClock = halfMoveClock;
    this.hash = hash;
    if (us === BLACK) {
      this.fullMoveNumber--;
    }

    return move;
  }

  isSquareAttacked(sq: Square88, byColor: Color): boolean {
    // Check pawn attacks
    const pawn = makePiece(byColor, PAWN);
    if (byColor === WHITE) {
      // White pawns attack diagonally upward
      if (isValidSquare(sq - 17) && this.squares[sq - 17] === pawn) return true;
      if (isValidSquare(sq - 15) && this.squares[sq - 15] === pawn) return true;
    } else {
      // Black pawns attack diagonally downward
      if (isValidSquare(sq + 17) && this.squares[sq + 17] === pawn) return true;
      if (isValidSquare(sq + 15) && this.squares[sq + 15] === pawn) return true;
    }

    // Check knight attacks
    const knight = makePiece(byColor, KNIGHT);
    for (const offset of KNIGHT_OFFSETS) {
      const target = sq + offset;
      if (isValidSquare(target) && this.squares[target] === knight) return true;
    }

    // Check king attacks
    const king = makePiece(byColor, KING);
    for (const offset of KING_OFFSETS) {
      const target = sq + offset;
      if (isValidSquare(target) && this.squares[target] === king) return true;
    }

    // Check bishop/queen diagonal attacks
    const bishop = makePiece(byColor, BISHOP);
    const queen = makePiece(byColor, QUEEN);
    for (const offset of BISHOP_OFFSETS) {
      let target = sq + offset;
      while (isValidSquare(target)) {
        const p = this.squares[target]!;
        if (p !== EMPTY) {
          if (p === bishop || p === queen) return true;
          break;
        }
        target += offset;
      }
    }

    // Check rook/queen straight attacks
    const rook = makePiece(byColor, ROOK);
    for (const offset of ROOK_OFFSETS) {
      let target = sq + offset;
      while (isValidSquare(target)) {
        const p = this.squares[target]!;
        if (p !== EMPTY) {
          if (p === rook || p === queen) return true;
          break;
        }
        target += offset;
      }
    }

    return false;
  }

  isInCheck(color?: Color): boolean {
    const c = color ?? this.turn;
    return this.isSquareAttacked(this.kings[c]!, (1 - c) as Color);
  }

  clone(): Board {
    const b = new Board();
    b.squares = new Uint8Array(this.squares);
    b.turn = this.turn;
    b.castling = this.castling;
    b.enPassant = this.enPassant;
    b.halfMoveClock = this.halfMoveClock;
    b.fullMoveNumber = this.fullMoveNumber;
    b.hash = this.hash;
    b.kings = [this.kings[0]!, this.kings[1]!];
    b.pieceList = [];
    for (let i = 0; i < 15; i++) {
      b.pieceList[i] = this.pieceList[i] ? [...this.pieceList[i]!] : [];
    }
    b.history = [];
    return b;
  }

  private removePiece(piece: Piece, sq: Square88): void {
    const list = this.pieceList[piece]!;
    const idx = list.indexOf(sq);
    if (idx !== -1) {
      list[idx] = list[list.length - 1]!;
      list.pop();
    }
  }

  private addPiece(piece: Piece, sq: Square88): void {
    this.pieceList[piece]!.push(sq);
  }
}
