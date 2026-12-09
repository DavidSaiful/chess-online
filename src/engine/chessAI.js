import { Chess } from 'chess.js';

const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-Square Tables from White's perspective (rank 8 at index 0, rank 1 at index 7)
const PST = {
  p: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5, 5, 10, 25, 25, 10, 5, 5],
    [0, 0, 0, 20, 20, 0, 0, 0],
    [5, -5, -10, 0, 0, -10, -5, 5],
    [5, 10, 10, -20, -20, 10, 10, 5],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ],
  n: [
    [-50, -40, -30, -30, -30, -30, -40, -50],
    [-40, -20, 0, 0, 0, 0, -20, -40],
    [-30, 0, 10, 15, 15, 10, 0, -30],
    [-30, 5, 15, 20, 20, 15, 5, -30],
    [-30, 0, 15, 20, 20, 15, 0, -30],
    [-30, 5, 10, 15, 15, 10, 5, -30],
    [-40, -20, 0, 5, 5, 0, -20, -40],
    [-50, -40, -30, -30, -30, -30, -40, -50],
  ],
  b: [
    [-20, -10, -10, -10, -10, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 10, 10, 5, 0, -10],
    [-10, 5, 5, 10, 10, 5, 5, -10],
    [-10, 0, 10, 10, 10, 10, 0, -10],
    [-10, 10, 10, 10, 10, 10, 10, -10],
    [-10, 5, 0, 0, 0, 0, 5, -10],
    [-20, -10, -10, -10, -10, -10, -10, -20],
  ],
  r: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [5, 10, 10, 10, 10, 10, 10, 5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [0, 0, 0, 5, 5, 0, 0, 0],
  ],
  q: [
    [-20, -10, -10, -5, -5, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 5, 5, 5, 0, -10],
    [-5, 0, 5, 5, 5, 5, 0, -5],
    [0, 0, 5, 5, 5, 5, 0, -5],
    [-10, 5, 5, 5, 5, 5, 0, -10],
    [-10, 0, 5, 0, 0, 0, 0, -10],
    [-20, -10, -10, -5, -5, -10, -10, -20],
  ],
  k: [
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-20, -30, -30, -40, -40, -30, -30, -20],
    [-10, -20, -20, -20, -20, -20, -20, -10],
    [20, 20, 0, 0, 0, 0, 20, 20],
    [20, 30, 10, 0, 0, 10, 30, 20],
  ],
};

/**
 * Evaluate board from White's perspective (positive = good for White, negative = good for Black).
 */
function evaluateBoard(chess) {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial()) {
    return 0;
  }

  const board = chess.board();
  let score = 0;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = board[row][col];
      if (!square) continue;

      const baseValue = PIECE_VALUES[square.type] || 0;
      const pstRow = square.color === 'w' ? row : 7 - row;
      const positionalValue = PST[square.type]?.[pstRow]?.[col] || 0;
      const total = baseValue + positionalValue;

      score += square.color === 'w' ? total : -total;
    }
  }

  return score;
}

/**
 * Order moves for faster alpha-beta pruning (captures and promotions first).
 */
function orderMoves(moves) {
  return moves.sort((a, b) => {
    const scoreA =
      (a.captured ? 10 * (PIECE_VALUES[a.captured] || 0) - (PIECE_VALUES[a.piece] || 0) : 0) +
      (a.promotion ? 800 : 0) +
      (a.san.includes('+') ? 50 : 0);
    const scoreB =
      (b.captured ? 10 * (PIECE_VALUES[b.captured] || 0) - (PIECE_VALUES[b.piece] || 0) : 0) +
      (b.promotion ? 800 : 0) +
      (b.san.includes('+') ? 50 : 0);
    return scoreB - scoreA;
  });
}

function minimax(chess, depth, alpha, beta, isMaximizing) {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (evaluation > maxEval) maxEval = evaluation;
      if (evaluation > alpha) alpha = evaluation;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (evaluation < minEval) minEval = evaluation;
      if (evaluation < beta) beta = evaluation;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

/**
 * Compute the best move for the current position given a FEN string and difficulty.
 * @param {string} fen - Current board FEN
 * @param {'easy' | 'medium' | 'hard'} difficulty
 * @returns {object | null} A verbose chess.js move object or null if game over
 */
export function getBestMove(fen, difficulty = 'medium') {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });

  if (moves.length === 0) return null;

  // Easy mode: mostly random with slight preference for captures
  if (difficulty === 'easy') {
    const captures = moves.filter((m) => m.captured || m.promotion);
    if (captures.length > 0 && Math.random() < 0.55) {
      return captures[Math.floor(Math.random() * captures.length)];
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const depth = difficulty === 'hard' ? 3 : 2;
  const isMaximizing = chess.turn() === 'w';
  const orderedMoves = orderMoves(moves);

  let bestMove = orderedMoves[0];
  let bestValue = isMaximizing ? -Infinity : Infinity;

  for (const move of orderedMoves) {
    chess.move(move);
    const boardValue = minimax(chess, depth - 1, -Infinity, Infinity, !isMaximizing);
    chess.undo();

    // Small random tie-breaker so AI varies openings slightly
    const jitter = (Math.random() - 0.5) * 6;
    const adjustedValue = boardValue + jitter;

    if (isMaximizing) {
      if (adjustedValue > bestValue) {
        bestValue = adjustedValue;
        bestMove = move;
      }
    } else {
      if (adjustedValue < bestValue) {
        bestValue = adjustedValue;
        bestMove = move;
      }
    }
  }

  return bestMove;
}

const PIECE_ID_LABEL = {
  p: 'Pion',
  n: 'Kuda',
  b: 'Gajah',
  r: 'Benteng',
  q: 'Menteri',
  k: 'Raja',
};

const CENTER_SQUARES = new Set(['d4', 'e4', 'd5', 'e5', 'c4', 'f4', 'c5', 'f5']);

function describeMoveAction(move) {
  if (!move) return '';
  const pieceName = PIECE_ID_LABEL[move.piece] || 'Bidak';
  const parts = [];

  if (move.san === 'O-O') {
    parts.push('Melakukan rokade pendek untuk mengamankan Raja dan mengaktifkan Benteng.');
  } else if (move.san === 'O-O-O') {
    parts.push('Melakukan rokade panjang untuk mengamankan Raja dan membawa Benteng ke jalur tengah.');
  } else {
    let base = `${pieceName} bergerak dari ${move.from} ke ${move.to}`;
    if (move.captured) {
      const capName = PIECE_ID_LABEL[move.captured] || 'bidak';
      base += ` sambil memakan ${capName} lawan`;
    }
    if (move.promotion) {
      const promoName = PIECE_ID_LABEL[move.promotion] || 'Menteri';
      base += ` dan promosi menjadi ${promoName}`;
    }
    parts.push(`${base}.`);
  }

  if (move.san.includes('#')) {
    parts.push('Langkah mematikan — langsung menghasilkan Skakmat!');
  } else if (move.san.includes('+')) {
    parts.push('Memberikan tekanan Skak kepada Raja lawan sehingga memaksa lawan bertahan.');
  } else if (CENTER_SQUARES.has(move.to) && (move.piece === 'p' || move.piece === 'n' || move.piece === 'b')) {
    parts.push('Membantu menguasai petak pusat papan yang penting.');
  } else if ((move.piece === 'n' || move.piece === 'b') && (move.from[1] === '1' || move.from[1] === '8')) {
    parts.push('Mengembangkan perwira ke petak aktif.');
  }

  return parts.join(' ');
}

function findBestMoveWithScore(fen, depth = 2) {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) {
    return { bestMove: null, bestScore: evaluateBoard(chess) };
  }

  const isMaximizing = chess.turn() === 'w';
  const ordered = orderMoves(moves);
  let bestMove = ordered[0];
  let bestScore = isMaximizing ? -Infinity : Infinity;

  for (const move of ordered) {
    chess.move(move);
    const val = minimax(chess, Math.max(0, depth - 1), -Infinity, Infinity, !isMaximizing);
    chess.undo();

    if (isMaximizing) {
      if (val > bestScore) {
        bestScore = val;
        bestMove = move;
      }
    } else {
      if (val < bestScore) {
        bestScore = val;
        bestMove = move;
      }
    }
  }

  return { bestMove, bestScore };
}

/**
 * Analyze a move just played by the human player against AI.
 * Returns classification, centipawn loss, evaluation score, arrows, and Indonesian explanation.
 */
export function analyzePlayerMove(fenBefore, playedMove, fenAfter) {
  const mover = playedMove.color; // 'w' or 'b'
  const { bestMove, bestScore } = findBestMoveWithScore(fenBefore, 2);

  // Evaluate position after the player's actual move (depth 1 reply check)
  const afterChess = new Chess(fenAfter);
  const playedScore = afterChess.isGameOver()
    ? evaluateBoard(afterChess)
    : minimax(afterChess, 1, -Infinity, Infinity, afterChess.turn() === 'w');

  const isExactBest =
    bestMove &&
    bestMove.from === playedMove.from &&
    bestMove.to === playedMove.to &&
    (bestMove.promotion || 'q') === (playedMove.promotion || 'q');

  // Centipawn loss from the mover's perspective (0 = optimal, positive = worse)
  let cpLoss = 0;
  if (!isExactBest) {
    cpLoss = mover === 'w' ? bestScore - playedScore : playedScore - bestScore;
    if (cpLoss < 0) cpLoss = 0;
  }

  let quality;
  if (isExactBest || cpLoss <= 25) {
    quality = {
      id: 'best',
      label: 'Langkah Terbaik',
      symbol: '★',
      tone: 'emerald',
    };
  } else if (cpLoss <= 75) {
    quality = {
      id: 'good',
      label: 'Langkah Bagus',
      symbol: '✓',
      tone: 'sky',
    };
  } else if (cpLoss <= 160) {
    quality = {
      id: 'inaccuracy',
      label: 'Kurang Akurat',
      symbol: '?!',
      tone: 'amber',
    };
  } else if (cpLoss <= 300) {
    quality = {
      id: 'mistake',
      label: 'Kesalahan',
      symbol: '?',
      tone: 'orange',
    };
  } else {
    quality = {
      id: 'blunder',
      label: 'Blunder',
      symbol: '??',
      tone: 'rose',
    };
  }

  const actionDesc = describeMoveAction(playedMove);
  const lossPawns = (cpLoss / 100).toFixed(1);

  let feedback = actionDesc;
  if (quality.id === 'best') {
    feedback = `${actionDesc} Pilihan yang sangat tepat — mempertahankan posisi optimal Anda.`;
  } else if (quality.id === 'good') {
    feedback = `${actionDesc} Langkah solid dan tetap menjaga keseimbangan permainan.`;
  } else if (quality.id === 'inaccuracy') {
    feedback = `${actionDesc} Sedikit kurang akurat (turun ~${lossPawns} pion); ada peluang posisi yang lebih kuat.`;
  } else if (quality.id === 'mistake') {
    feedback = `${actionDesc} Kesalahan cukup besar (turun ~${lossPawns} pion) yang memberi kesempatan lawan mengambil inisiatif.`;
  } else {
    feedback = `${actionDesc} Blunder fatal (turun ~${lossPawns} pion)! Periksa apakah ada bidak yang tidak terjaga atau ancaman skak/taktik lawan.`;
  }

  let suggestion = null;
  if (bestMove && !isExactBest && cpLoss > 40) {
    suggestion = {
      san: bestMove.san,
      from: bestMove.from,
      to: bestMove.to,
      reason: `Saran lebih baik: ${bestMove.san} (${bestMove.from} → ${bestMove.to}). ${describeMoveAction(bestMove)}`,
    };
  }

  return {
    san: playedMove.san,
    from: playedMove.from,
    to: playedMove.to,
    color: mover,
    quality,
    cpLoss: Math.round(cpLoss),
    evalScore: playedScore, // White perspective centipawns
    feedback,
    suggestion,
  };
}

/**
 * Compute a clear hint (best move + Indonesian explanation) for the current board position.
 */
export function getPositionHint(fen) {
  const { bestMove, bestScore } = findBestMoveWithScore(fen, 2);
  if (!bestMove) return null;

  return {
    san: bestMove.san,
    from: bestMove.from,
    to: bestMove.to,
    evalScore: bestScore,
    explanation: `Rekomendasi langkah: ${bestMove.san} (${bestMove.from} → ${bestMove.to}). ${describeMoveAction(bestMove)}`,
  };
}

/**
 * Quick static evaluation for live eval bar updates after AI moves too.
 */
export function evaluateFenQuick(fen) {
  const chess = new Chess(fen);
  return evaluateBoard(chess);
}
