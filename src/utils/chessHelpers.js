export const PIECE_MATERIAL = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const PIECE_ORDER = {
  q: 1,
  r: 2,
  b: 3,
  n: 4,
  p: 5,
};

export const PIECE_UNICODE = {
  w: {
    k: '♔',
    q: '♕',
    r: '♖',
    b: '♗',
    n: '♘',
    p: '♙',
  },
  b: {
    k: '♚',
    q: '♛',
    r: '♜',
    b: '♝',
    n: '♞',
    p: '♟',
  },
};

export const PIECE_NAMES_ID = {
  q: 'Menteri',
  r: 'Benteng',
  b: 'Gajah',
  n: 'Kuda',
  p: 'Pion',
  k: 'Raja',
};

/**
 * Compute captured pieces for both sides and material advantage.
 * @param {import('chess.js').Chess} game
 */
export function getCapturedPieces(game) {
  const history = game.history({ verbose: true });
  const capturedByWhite = []; // Black pieces captured by White
  const capturedByBlack = []; // White pieces captured by Black

  for (const move of history) {
    if (move.captured) {
      if (move.color === 'w') {
        capturedByWhite.push(move.captured);
      } else {
        capturedByBlack.push(move.captured);
      }
    }
  }

  capturedByWhite.sort((a, b) => (PIECE_ORDER[a] || 9) - (PIECE_ORDER[b] || 9));
  capturedByBlack.sort((a, b) => (PIECE_ORDER[a] || 9) - (PIECE_ORDER[b] || 9));

  const whiteGain = capturedByWhite.reduce((sum, p) => sum + (PIECE_MATERIAL[p] || 0), 0);
  const blackGain = capturedByBlack.reduce((sum, p) => sum + (PIECE_MATERIAL[p] || 0), 0);
  const diff = whiteGain - blackGain;

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: diff > 0 ? diff : 0,
    blackAdvantage: diff < 0 ? Math.abs(diff) : 0,
  };
}

/**
 * Find the square of the King for a given color ('w' or 'b').
 * @param {import('chess.js').Chess} game
 * @param {'w' | 'b'} color
 */
export function findKingSquare(game, color) {
  const board = game.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (sq && sq.type === 'k' && sq.color === color) {
        return sq.square;
      }
    }
  }
  return null;
}

/**
 * Derive Indonesian human-readable game status.
 * @param {import('chess.js').Chess} game
 */
export function getGameStatus(game) {
  const turn = game.turn();
  const turnLabel = turn === 'w' ? 'Putih' : 'Hitam';

  if (game.isCheckmate()) {
    const winner = turn === 'w' ? 'Hitam' : 'Putih';
    return {
      isOver: true,
      title: 'Skakmat!',
      subtitle: `${winner} memenangkan permainan`,
      winner: turn === 'w' ? 'b' : 'w',
      badge: 'Skakmat',
      tone: 'emerald',
    };
  }

  if (game.isStalemate()) {
    return {
      isOver: true,
      title: 'Remis (Stalemate)',
      subtitle: `${turnLabel} tidak memiliki langkah legal`,
      winner: 'draw',
      badge: 'Remis',
      tone: 'amber',
    };
  }

  if (game.isThreefoldRepetition()) {
    return {
      isOver: true,
      title: 'Remis',
      subtitle: 'Pengulangan posisi 3 kali',
      winner: 'draw',
      badge: 'Remis',
      tone: 'amber',
    };
  }

  if (game.isInsufficientMaterial()) {
    return {
      isOver: true,
      title: 'Remis',
      subtitle: 'Material tidak cukup untuk skakmat',
      winner: 'draw',
      badge: 'Remis',
      tone: 'amber',
    };
  }

  if (game.isDraw()) {
    return {
      isOver: true,
      title: 'Remis (Aturan 50 Langkah)',
      subtitle: 'Permainan berakhir imbang',
      winner: 'draw',
      badge: 'Remis',
      tone: 'amber',
    };
  }

  if (game.inCheck()) {
    return {
      isOver: false,
      title: `Giliran ${turnLabel} — Skak!`,
      subtitle: 'Raja sedang terancam',
      winner: null,
      badge: 'Skak',
      tone: 'rose',
    };
  }

  return {
    isOver: false,
    title: `Giliran ${turnLabel}`,
    subtitle: 'Permainan berlangsung',
    winner: null,
    badge: 'Aktif',
    tone: 'slate',
  };
}
