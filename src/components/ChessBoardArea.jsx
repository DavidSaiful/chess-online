import { Chessboard } from 'react-chessboard';
import { Bot, Globe, User } from 'lucide-react';
import { PIECE_NAMES_ID, PIECE_UNICODE } from '../utils/chessHelpers';

const PROMOTION_PIECES = ['q', 'r', 'b', 'n'];

function PlayerBar({
  label,
  color,
  isActive,
  isAi,
  isOnlineOpponent,
  advantage,
  capturedPieces,
}) {
  return (
    <div
      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition-all ${
        isActive
          ? 'border-emerald-500/40 bg-[#171c24] shadow-sm shadow-emerald-500/5'
          : 'border-slate-800/80 bg-[#13161d]'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
            color === 'w'
              ? 'bg-slate-100 border-slate-300 text-slate-900'
              : 'bg-slate-900 border-slate-600 text-slate-100'
          }`}
        >
          {isAi ? (
            <Bot className="h-4 w-4" />
          ) : isOnlineOpponent ? (
            <Globe className="h-4 w-4" />
          ) : (
            <User className="h-4 w-4" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-100 truncate">
              {label}
            </span>
            {isActive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Giliran
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 min-h-[16px] text-sm leading-none text-slate-400">
            {capturedPieces.map((p, idx) => (
              <span key={`${color}-${p}-${idx}`}>
                {PIECE_UNICODE[color === 'w' ? 'b' : 'w'][p]}
              </span>
            ))}
            {advantage > 0 && (
              <span className="ml-1 text-[11px] font-semibold text-emerald-400 font-mono-chess">
                +{advantage}
              </span>
            )}
          </div>
        </div>
      </div>

      <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
        {color === 'w' ? 'Putih' : 'Hitam'}
      </span>
    </div>
  );
}

export default function ChessBoardArea({
  fen,
  boardOrientation,
  squareStyles,
  onSquareClick,
  onPieceDrop,
  canDragPiece,
  pendingPromotion,
  onSelectPromotion,
  onCancelPromotion,
  turn,
  isGameOver,
  gameMode,
  playerColor,
  aiDifficulty,
  captured,
}) {
  const topColor = boardOrientation === 'white' ? 'b' : 'w';
  const bottomColor = boardOrientation === 'white' ? 'w' : 'b';

  const getPlayerLabel = (color) => {
    if (gameMode === 'online') {
      return color === playerColor ? 'Anda (Online)' : 'Lawan Online';
    }
    if (gameMode === 'ai') {
      const diffLabel =
        aiDifficulty === 'easy'
          ? 'Mudah'
          : aiDifficulty === 'hard'
            ? 'Sulit'
            : 'Sedang';
      return color === playerColor ? 'Anda' : `Komputer (${diffLabel})`;
    }
    return color === 'w' ? 'Pemain Putih' : 'Pemain Hitam';
  };

  const isColorAi = (color) => gameMode === 'ai' && color !== playerColor;
  const isColorOnlineOpponent = (color) =>
    gameMode === 'online' && color !== playerColor;

  const boardOptions = {
    id: 'grandmaster-dark-board',
    position: fen,
    boardOrientation,
    squareStyles,
    onSquareClick,
    onPieceDrop,
    canDragPiece,
    allowDragging: !isGameOver,
    dragActivationDistance: 4,
    showAnimations: true,
    animationDurationInMs: 220,
    showNotation: true,
    boardStyle: {
      borderRadius: '10px',
      boxShadow: '0 20px 50px -12px rgba(0, 0, 0, 0.75)',
    },
    lightSquareStyle: {
      backgroundColor: '#d9e0d4',
    },
    darkSquareStyle: {
      backgroundColor: '#587a5e',
    },
    dropSquareStyle: {
      boxShadow: 'inset 0 0 1px 4px rgba(16, 185, 129, 0.8)',
    },
    lightSquareNotationStyle: {
      color: '#46634b',
      fontWeight: 600,
    },
    darkSquareNotationStyle: {
      color: '#dce3d7',
      fontWeight: 600,
    },
  };

  return (
    <div className="w-full max-w-[600px] mx-auto flex flex-col gap-3">
      {/* Top Player Bar */}
      <PlayerBar
        label={getPlayerLabel(topColor)}
        color={topColor}
        isActive={!isGameOver && turn === topColor}
        isAi={isColorAi(topColor)}
        isOnlineOpponent={isColorOnlineOpponent(topColor)}
        advantage={topColor === 'w' ? captured.whiteAdvantage : captured.blackAdvantage}
        capturedPieces={
          topColor === 'w' ? captured.capturedByWhite : captured.capturedByBlack
        }
      />

      {/* Board Container */}
      <div className="relative rounded-2xl border border-slate-800/90 bg-[#14171f] p-2 sm:p-3 shadow-2xl shadow-black/50">
        <div className="w-full aspect-square">
          <Chessboard options={boardOptions} />
        </div>

        {/* Promotion Modal Overlay */}
        {pendingPromotion && (
          <div className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-black/65 backdrop-blur-[2px] p-4">
            <div className="w-full max-w-xs rounded-2xl border border-slate-700 bg-[#161a23] p-5 shadow-2xl">
              <h3 className="text-center text-sm font-bold text-slate-100">
                Promosi Pion
              </h3>
              <p className="mt-1 text-center text-xs text-slate-400">
                Pilih bidak pengganti pion Anda
              </p>

              <div className="mt-4 grid grid-cols-4 gap-2">
                {PROMOTION_PIECES.map((piece) => (
                  <button
                    key={piece}
                    type="button"
                    onClick={() => onSelectPromotion(piece)}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-700/80 bg-[#0f1117] py-3 hover:border-emerald-500/60 hover:bg-slate-800 transition-all cursor-pointer"
                  >
                    <span className="text-3xl leading-none text-slate-100">
                      {PIECE_UNICODE[pendingPromotion.color][piece]}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">
                      {PIECE_NAMES_ID[piece]}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onCancelPromotion}
                className="mt-3 w-full rounded-lg py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Player Bar */}
      <PlayerBar
        label={getPlayerLabel(bottomColor)}
        color={bottomColor}
        isActive={!isGameOver && turn === bottomColor}
        isAi={isColorAi(bottomColor)}
        isOnlineOpponent={isColorOnlineOpponent(bottomColor)}
        advantage={bottomColor === 'w' ? captured.whiteAdvantage : captured.blackAdvantage}
        capturedPieces={
          bottomColor === 'w' ? captured.capturedByWhite : captured.capturedByBlack
        }
      />
    </div>
  );
}
