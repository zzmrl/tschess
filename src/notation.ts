import { Board } from './board.ts';
import { generateLegalMoves } from './movegen.ts';
import {
  type Move, type Square88, type PieceType,
  WHITE, BLACK, EMPTY, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
  pieceType, pieceColor, squareToAlgebraic, algebraicToSquare, squareFile, squareRank,
  isPromotion, isCapture, promotionPieceType,
  MOVE_CASTLE_KING, MOVE_CASTLE_QUEEN,
  MOVE_NORMAL, MOVE_CAPTURE, MOVE_DOUBLE_PAWN, MOVE_EN_PASSANT,
  MOVE_PROMOTE_QUEEN, MOVE_PROMOTE_ROOK, MOVE_PROMOTE_BISHOP, MOVE_PROMOTE_KNIGHT,
  MOVE_PROMOTE_CAPTURE_QUEEN, MOVE_PROMOTE_CAPTURE_ROOK, MOVE_PROMOTE_CAPTURE_BISHOP, MOVE_PROMOTE_CAPTURE_KNIGHT,
  makePiece,
} from './types.ts';

const PIECE_SAN: Record<number, string> = {
  [KNIGHT]: 'N',
  [BISHOP]: 'B',
  [ROOK]: 'R',
  [QUEEN]: 'Q',
  [KING]: 'K',
};

const SAN_PIECE: Record<string, number> = {
  'N': KNIGHT, 'B': BISHOP, 'R': ROOK, 'Q': QUEEN, 'K': KING,
};

export function moveToSan(board: Board, move: Move): string {
  // Castling
  if (move.flag === MOVE_CASTLE_KING) return 'O-O';
  if (move.flag === MOVE_CASTLE_QUEEN) return 'O-O-O';

  const pt = pieceType(move.piece);
  let san = '';

  if (pt === PAWN) {
    if (isCapture(move.flag)) {
      san = String.fromCharCode(97 + squareFile(move.from)) + 'x';
    }
    san += squareToAlgebraic(move.to);
    if (isPromotion(move.flag)) {
      san += '=' + PIECE_SAN[promotionPieceType(move.flag)];
    }
  } else {
    san = PIECE_SAN[pt]!;

    // Disambiguation: check if other pieces of same type can reach same square
    const legalMoves = generateLegalMoves(board);
    const ambiguous = legalMoves.filter(m =>
      m.to === move.to &&
      pieceType(m.piece) === pt &&
      m.from !== move.from &&
      pieceColor(m.piece) === pieceColor(move.piece)
    );

    if (ambiguous.length > 0) {
      const sameFile = ambiguous.some(m => squareFile(m.from) === squareFile(move.from));
      const sameRank = ambiguous.some(m => squareRank(m.from) === squareRank(move.from));

      if (!sameFile) {
        san += String.fromCharCode(97 + squareFile(move.from));
      } else if (!sameRank) {
        san += String.fromCharCode(49 + squareRank(move.from));
      } else {
        san += squareToAlgebraic(move.from);
      }
    }

    if (isCapture(move.flag)) {
      san += 'x';
    }
    san += squareToAlgebraic(move.to);
  }

  // Check/checkmate suffix
  board.makeMove(move);
  const inCheck = board.isInCheck();
  if (inCheck) {
    const opponentMoves = generateLegalMoves(board);
    san += opponentMoves.length === 0 ? '#' : '+';
  }
  board.undoMove();

  return san;
}

export function sanToMove(board: Board, san: string): Move | null {
  // Handle castling
  const cleanSan = san.replace(/[+#!?]/g, '');

  if (cleanSan === 'O-O' || cleanSan === '0-0') {
    const moves = generateLegalMoves(board);
    return moves.find(m => m.flag === MOVE_CASTLE_KING) || null;
  }
  if (cleanSan === 'O-O-O' || cleanSan === '0-0-0') {
    const moves = generateLegalMoves(board);
    return moves.find(m => m.flag === MOVE_CASTLE_QUEEN) || null;
  }

  let s = cleanSan;
  let pt: PieceType = PAWN;
  let promoType: PieceType | null = null;
  let toFile = -1;
  let toRank = -1;
  let fromFile = -1;
  let fromRank = -1;
  let isCaptureSan = false;

  // Check for promotion: e.g., e8=Q
  const promoIdx = s.indexOf('=');
  if (promoIdx !== -1) {
    promoType = SAN_PIECE[s[promoIdx + 1]!.toUpperCase()]! as PieceType;
    s = s.substring(0, promoIdx);
  }

  // Remove capture indicator
  s = s.replace('x', () => { isCaptureSan = true; return ''; });

  // Parse piece type
  if (s.length > 0 && s[0]! >= 'A' && s[0]! <= 'Z') {
    pt = SAN_PIECE[s[0]!]! as PieceType;
    s = s.substring(1);
  }

  // The last two chars should be the target square
  if (s.length >= 2) {
    toFile = s.charCodeAt(s.length - 2) - 97;
    toRank = s.charCodeAt(s.length - 1) - 49;
    s = s.substring(0, s.length - 2);
  }

  // Remaining chars are disambiguation
  if (s.length >= 1) {
    const c = s[0]!;
    if (c >= 'a' && c <= 'h') {
      fromFile = c.charCodeAt(0) - 97;
    } else if (c >= '1' && c <= '8') {
      fromRank = c.charCodeAt(0) - 49;
    }
  }
  if (s.length >= 2) {
    const c = s[1]!;
    if (c >= '1' && c <= '8') {
      fromRank = c.charCodeAt(0) - 49;
    }
  }

  if (toFile < 0 || toRank < 0) return null;

  const legalMoves = generateLegalMoves(board);
  const candidates = legalMoves.filter(m => {
    if (pieceType(m.piece) !== pt) return false;
    if (squareFile(m.to) !== toFile || squareRank(m.to) !== toRank) return false;
    if (fromFile >= 0 && squareFile(m.from) !== fromFile) return false;
    if (fromRank >= 0 && squareRank(m.from) !== fromRank) return false;
    if (promoType !== null && (!isPromotion(m.flag) || promotionPieceType(m.flag) !== promoType)) return false;
    if (promoType === null && isPromotion(m.flag) && promotionPieceType(m.flag) !== QUEEN) return false;
    return true;
  });

  if (candidates.length === 1) return candidates[0]!;
  // If multiple with default queen promotion, prefer queen
  if (candidates.length > 1 && promoType === null) {
    const queenPromo = candidates.find(m => !isPromotion(m.flag) || promotionPieceType(m.flag) === QUEEN);
    if (queenPromo) return queenPromo;
  }
  return candidates[0] || null;
}

export function moveToUci(move: Move): string {
  let s = squareToAlgebraic(move.from) + squareToAlgebraic(move.to);
  if (isPromotion(move.flag)) {
    const pt = promotionPieceType(move.flag);
    const chars: Record<number, string> = { [KNIGHT]: 'n', [BISHOP]: 'b', [ROOK]: 'r', [QUEEN]: 'q' };
    s += chars[pt];
  }
  return s;
}

export function uciToMove(board: Board, uci: string): Move | null {
  const from = algebraicToSquare(uci.substring(0, 2));
  const to = algebraicToSquare(uci.substring(2, 4));
  const promoChar = uci.length > 4 ? uci[4] : null;

  const legalMoves = generateLegalMoves(board);
  return legalMoves.find(m => {
    if (m.from !== from || m.to !== to) return false;
    if (promoChar) {
      if (!isPromotion(m.flag)) return false;
      const pt = promotionPieceType(m.flag);
      const chars: Record<number, string> = { [KNIGHT]: 'n', [BISHOP]: 'b', [ROOK]: 'r', [QUEEN]: 'q' };
      return chars[pt] === promoChar;
    }
    return !isPromotion(m.flag) || promotionPieceType(m.flag) === QUEEN;
  }) || null;
}

// PGN parsing/serialization
export interface PgnData {
  headers: Record<string, string>;
  moves: string[]; // SAN moves
  result: string;
}

export function gameToPgn(
  headers: Record<string, string>,
  sanMoves: string[],
  result: string,
): string {
  let pgn = '';

  // Headers
  const orderedKeys = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result'];
  const allKeys = [...new Set([...orderedKeys.filter(k => k in headers), ...Object.keys(headers)])];
  for (const key of allKeys) {
    pgn += `[${key} "${headers[key]}"]\n`;
  }
  pgn += '\n';

  // Moves
  let line = '';
  for (let i = 0; i < sanMoves.length; i++) {
    const moveNum = Math.floor(i / 2) + 1;
    let token = '';
    if (i % 2 === 0) {
      token = `${moveNum}. ${sanMoves[i]}`;
    } else {
      token = sanMoves[i]!;
    }
    if (line.length + token.length + 1 > 80) {
      pgn += line + '\n';
      line = token;
    } else {
      line += (line.length > 0 ? ' ' : '') + token;
    }
  }
  if (result) {
    if (line.length + result.length + 1 > 80) {
      pgn += line + '\n';
      line = result;
    } else {
      line += (line.length > 0 ? ' ' : '') + result;
    }
  }
  pgn += line;

  return pgn;
}

export function parsePgn(pgn: string): PgnData {
  const headers: Record<string, string> = {};
  const lines = pgn.split('\n');
  let moveText = '';

  for (const line of lines) {
    const trimmed = line.trim();
    const headerMatch = trimmed.match(/^\[(\w+)\s+"(.*)"\]$/);
    if (headerMatch) {
      headers[headerMatch[1]!] = headerMatch[2]!;
    } else if (trimmed.length > 0) {
      moveText += ' ' + trimmed;
    }
  }

  // Extract result
  let result = '*';
  const resultMatch = moveText.match(/(1-0|0-1|1\/2-1\/2|\*)$/);
  if (resultMatch) {
    result = resultMatch[1]!;
    moveText = moveText.substring(0, moveText.length - result.length).trim();
  }

  // Parse moves - remove move numbers and annotations
  const tokens = moveText.trim().split(/\s+/);
  const moves: string[] = [];
  for (const token of tokens) {
    // Skip move numbers like "1." or "1..."
    if (/^\d+\./.test(token)) {
      const moveAfterNum = token.replace(/^\d+\.+\s*/, '');
      if (moveAfterNum) moves.push(moveAfterNum);
    } else if (token && !['', '*', '1-0', '0-1', '1/2-1/2'].includes(token)) {
      moves.push(token);
    }
  }

  return { headers, moves, result };
}
