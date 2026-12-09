import { useEffect, useMemo, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import {
  Bot,
  Box,
  Clock,
  Flame,
  Globe,
  Grid2x2,
  Shield,
  Sparkles,
  Swords,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PIECE_NAMES_ID, PIECE_UNICODE } from '../utils/chessHelpers';
import { createUltimatePieces } from './UltimatePieces';

const PROMOTION_PIECES = ['q', 'r', 'b', 'n'];

const EMBER_POSITIONS = [
  { left: '12%', bottom: '8%', delay: '0s' },
  { left: '28%', bottom: '4%', delay: '1.1s' },
  { left: '54%', bottom: '6%', delay: '0.5s' },
  { left: '76%', bottom: '9%', delay: '1.8s' },
  { left: '89%', bottom: '5%', delay: '0.9s' },
];

/**
 * Convert algebraic square (e.g. 'e4') to percentage (left%, top%) on the 8x8 board.
 */
function squareToPercent(square, orientation) {
  if (!square || square.length < 2) return { left: 50, top: 50 };
  const fileIdx = square.charCodeAt(0) - 97; // 0..7 (a..h)
  const rankIdx = parseInt(square[1], 10) - 1; // 0..7 (1..8)
  if (fileIdx < 0 || fileIdx > 7 || Number.isNaN(rankIdx) || rankIdx < 0 || rankIdx > 7) {
    return { left: 50, top: 50 };
  }
  const col = orientation === 'white' ? fileIdx : 7 - fileIdx;
  const row = orientation === 'white' ? 7 - rankIdx : rankIdx;
  return {
    left: (col + 0.5) * 12.5,
    top: (row + 0.5) * 12.5,
  };
}

function PlayerBar({
  label,
  color,
  isActive,
  isAi,
  isOnlineOpponent,
  advantage,
  capturedPieces,
  turnTimeLimit,
  timeLeft,
  is3DBattle,
}) {
  const showTimer = turnTimeLimit > 0;
  const displayedSeconds = isActive ? Math.max(0, Math.ceil(timeLeft)) : turnTimeLimit;
  const isCritical = isActive && showTimer && displayedSeconds <= 3;
  const isWarning = isActive && showTimer && displayedSeconds > 3 && displayedSeconds <= 5;

  return (
    <div
      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition-all ${
        isCritical
          ? 'border-rose-500/60 bg-rose-950/25 shadow-sm shadow-rose-500/10'
          : isActive
            ? is3DBattle
              ? 'border-amber-500/45 bg-gradient-to-r from-[#1c1814] to-[#161922] shadow-sm shadow-amber-500/10'
              : 'border-emerald-500/40 bg-[#171c24] shadow-sm shadow-emerald-500/5'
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
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  is3DBattle
                    ? 'bg-amber-500/15 text-amber-300'
                    : 'bg-emerald-500/15 text-emerald-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full animate-pulse ${
                    is3DBattle ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                />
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

      <div className="flex items-center gap-2.5 shrink-0">
        {showTimer && (
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono-chess text-xs font-bold transition-colors ${
              isCritical
                ? 'border-rose-500/60 bg-rose-500/20 text-rose-300 animate-pulse'
                : isWarning
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : isActive
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-[#0e1015] text-slate-500'
            }`}
            title="Sisa waktu langkah"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>00:{String(displayedSeconds).padStart(2, '0')}</span>
          </div>
        )}
        <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
          {color === 'w' ? 'Putih' : 'Hitam'}
        </span>
      </div>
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
  turnTimeLimit = 0,
  timeLeft = 0,
  tournamentMatch = null,
  analysisArrows = [],
  battleEvent = null,
  soundEnabled = true,
  onToggleSound,
  sessionScore = { white: 0, black: 0 },
}) {
  const [is3DBattle, setIs3DBattle] = useState(true);
  const [activeFx, setActiveFx] = useState(null);
  const [isShaking, setIsShaking] = useState(false);

  const ultimatePieces = useMemo(() => createUltimatePieces(), []);

  // Trigger dramatic battle clash FX & shake when a capture/check/castle/promotion occurs
  useEffect(() => {
    if (!battleEvent || battleEvent.type === 'move') return;

    setActiveFx(battleEvent);
    if (battleEvent.type === 'capture' || battleEvent.type === 'check') {
      setIsShaking(true);
    }

    const shakeTimer = setTimeout(() => setIsShaking(false), 340);
    const fxTimer = setTimeout(() => setActiveFx(null), 1850);
    return () => {
      clearTimeout(shakeTimer);
      clearTimeout(fxTimer);
    };
  }, [battleEvent]);

  const topColor = boardOrientation === 'white' ? 'b' : 'w';
  const bottomColor = boardOrientation === 'white' ? 'w' : 'b';

  const getPlayerLabel = (color) => {
    if (gameMode === 'tournament' && tournamentMatch) {
      const name =
        color === 'w'
          ? tournamentMatch.whiteName || 'Menunggu…'
          : tournamentMatch.blackName || 'Menunggu lawan…';
      return color === playerColor ? `${name} (Anda)` : name;
    }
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
    (gameMode === 'online' || gameMode === 'tournament') && color !== playerColor;

  const boardOptions = {
    id: 'grandmaster-dark-board',
    position: fen,
    boardOrientation,
    pieces: is3DBattle ? ultimatePieces : undefined,
    squareStyles,
    arrows: analysisArrows,
    clearArrowsOnPositionChange: false,
    onSquareClick,
    onPieceDrop,
    canDragPiece,
    allowDragging: !isGameOver,
    dragActivationDistance: 4,
    showAnimations: true,
    animationDurationInMs: 240,
    showNotation: true,
    boardStyle: {
      borderRadius: '8px',
      boxShadow: is3DBattle
        ? 'inset 0 0 0 2px rgba(234, 179, 8, 0.55)'
        : '0 20px 50px -12px rgba(0, 0, 0, 0.75)',
    },
    lightSquareStyle: {
      backgroundColor: is3DBattle ? '#efe6d2' : '#d9e0d4',
      backgroundImage: is3DBattle
        ? 'linear-gradient(135deg, rgba(255,255,255,0.55) 0%, rgba(214,193,152,0.22) 52%, rgba(255,250,235,0.35) 100%)'
        : undefined,
    },
    darkSquareStyle: {
      backgroundColor: is3DBattle ? '#2f2217' : '#587a5e',
      backgroundImage: is3DBattle
        ? 'linear-gradient(135deg, rgba(161,115,52,0.22) 0%, rgba(34,22,13,0.45) 55%, rgba(12,8,5,0.65) 100%)'
        : undefined,
    },
    dropSquareStyle: {
      boxShadow: is3DBattle
        ? 'inset 0 0 3px 4px rgba(250, 204, 21, 0.9)'
        : 'inset 0 0 1px 4px rgba(16, 185, 129, 0.8)',
    },
    lightSquareNotationStyle: {
      color: is3DBattle ? '#6b4c24' : '#46634b',
      fontWeight: 800,
    },
    darkSquareNotationStyle: {
      color: is3DBattle ? '#f3d285' : '#dce3d7',
      fontWeight: 800,
    },
  };

  const fxCoords = activeFx?.square
    ? squareToPercent(activeFx.square, boardOrientation)
    : null;

  return (
    <div className="w-full max-w-[610px] mx-auto flex flex-col gap-3">
      {/* Top Battlefield Controls Strip + Ultimate Scoreboard */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="inline-flex items-center rounded-xl border border-slate-800 bg-[#13161d] p-1 gap-1">
          <button
            type="button"
            onClick={() => setIs3DBattle(true)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
              is3DBattle
                ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            <span>Ultimate 3D</span>
          </button>
          <button
            type="button"
            onClick={() => setIs3DBattle(false)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
              !is3DBattle
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Grid2x2 className="h-3.5 w-3.5" />
            <span>2D Klasik</span>
          </button>
        </div>

        {/* Ultimate White vs Black Score Pill */}
        <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-gradient-to-r from-[#1a1611] via-[#151820] to-[#1a1611] px-3 py-1 text-[11px] font-bold tracking-wide">
          <span className="text-slate-100">WHITE</span>
          <span className="font-mono-chess text-amber-300">
            {sessionScore.white} - {sessionScore.black}
          </span>
          <span className="text-amber-400">BLACK</span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            soundEnabled
              ? 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
              : 'border-slate-800 bg-[#13161d] text-slate-500 hover:text-slate-300'
          }`}
          title="Aktifkan/matikan efek suara peperangan"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Suara</span>
            </>
          ) : (
            <>
              <VolumeX className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Bisu</span>
            </>
          )}
        </button>
      </div>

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
        turnTimeLimit={turnTimeLimit}
        timeLeft={timeLeft}
        is3DBattle={is3DBattle}
      />

      {/* 3D Battlefield Stage */}
      <div className="relative battle-stage-3d py-1">
        {/* Ambient War Glow & Floating Embers in 3D Mode */}
        {is3DBattle && (
          <div className="pointer-events-none absolute -inset-2 rounded-3xl overflow-hidden -z-10">
            <div
              className={`absolute inset-0 transition-opacity duration-500 ${
                activeFx?.type === 'check'
                  ? 'bg-[radial-gradient(circle_at_50%_50%,rgba(239,68,68,0.28),transparent_70%)]'
                  : 'bg-[radial-gradient(circle_at_50%_55%,rgba(217,119,6,0.18),rgba(180,83,9,0.06)_45%,transparent_72%)]'
              }`}
            />
            {EMBER_POSITIONS.map((em, idx) => (
              <span
                key={idx}
                className="ember-dot absolute h-1.5 w-1.5 rounded-full bg-amber-400/80 shadow-[0_0_8px_rgba(245,158,11,0.9)]"
                style={{
                  left: em.left,
                  bottom: em.bottom,
                  animationDelay: em.delay,
                }}
              />
            ))}
          </div>
        )}

        {/* Board Frame with 3D War Table Bevel */}
        <div
          className={`relative rounded-2xl p-2.5 sm:p-3.5 ${
            is3DBattle
              ? 'border-2 border-amber-700/50 bg-gradient-to-b from-[#2b241c] via-[#1c1814] to-[#12100d] battle-board-3d'
              : 'border border-slate-800/90 bg-[#14171f] shadow-2xl shadow-black/50 battle-board-2d'
          } ${
            isShaking
              ? is3DBattle
                ? 'animate-battle-shake-3d'
                : 'animate-battle-shake-2d'
              : ''
          }`}
        >
          {/* Decorative bronze corner rivets in 3D War Mode */}
          {is3DBattle && (
            <>
              <span className="pointer-events-none absolute left-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500/60 ring-1 ring-amber-300/40" />
              <span className="pointer-events-none absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500/60 ring-1 ring-amber-300/40" />
              <span className="pointer-events-none absolute left-1.5 bottom-1.5 h-2 w-2 rounded-full bg-amber-500/60 ring-1 ring-amber-300/40" />
              <span className="pointer-events-none absolute right-1.5 bottom-1.5 h-2 w-2 rounded-full bg-amber-500/60 ring-1 ring-amber-300/40" />
            </>
          )}

          {/* Chessboard + Impact Overlay */}
          <div className="relative w-full aspect-square">
            <Chessboard options={boardOptions} />

            {/* Square-Specific Battle Impact FX (Capture / Check / Castle / Promotion) */}
            {activeFx && fxCoords && (
              <div
                key={activeFx.id}
                className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-lg"
              >
                {/* Expanding Shockwave Ring (White Celestial Light vs Black Crimson-Gold) */}
                <div
                  className={`animate-clash-ring absolute h-16 w-16 sm:h-20 sm:w-20 rounded-full border-4 ${
                    activeFx.type === 'check'
                      ? 'border-rose-500 bg-rose-500/25 shadow-[0_0_28px_rgba(244,63,94,0.95)]'
                      : activeFx.type === 'castle'
                        ? 'border-sky-400 bg-sky-400/20 shadow-[0_0_24px_rgba(56,189,248,0.85)]'
                        : activeFx.attackerColor === 'w'
                          ? 'border-yellow-200 bg-white/30 shadow-[0_0_32px_rgba(255,250,220,0.98)]'
                          : 'border-rose-500 bg-amber-500/30 shadow-[0_0_30px_rgba(239,68,68,0.95)]'
                  }`}
                  style={{
                    left: `${fxCoords.left}%`,
                    top: `${fxCoords.top}%`,
                  }}
                />

                {/* Popping Combat Emblem */}
                <div
                  className={`animate-clash-icon absolute flex h-11 w-11 items-center justify-center rounded-full shadow-lg ${
                    activeFx.type === 'check'
                      ? 'bg-rose-600/95 text-white'
                      : activeFx.type === 'castle'
                        ? 'bg-sky-600/95 text-white'
                        : activeFx.attackerColor === 'w'
                          ? 'bg-gradient-to-br from-white via-amber-100 to-yellow-400 text-slate-950'
                          : 'bg-gradient-to-br from-rose-600 via-red-700 to-amber-500 text-white'
                  }`}
                  style={{
                    left: `${fxCoords.left}%`,
                    top: `${fxCoords.top}%`,
                  }}
                >
                  {activeFx.type === 'check' ? (
                    <Flame className="h-6 w-6" />
                  ) : activeFx.type === 'castle' ? (
                    <Shield className="h-6 w-6" />
                  ) : activeFx.attackerColor === 'w' ? (
                    <Sparkles className="h-6 w-6" />
                  ) : (
                    <Swords className="h-6 w-6" />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Floating Battle Event Banner */}
          {activeFx && (
            <div
              key={`banner-${activeFx.id}`}
              className={`animate-battle-banner pointer-events-none absolute left-1/2 top-4 z-30 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold shadow-xl backdrop-blur-md flex items-center gap-1.5 ${
                activeFx.type === 'check'
                  ? 'border-rose-400/70 bg-rose-950/90 text-rose-200'
                  : activeFx.type === 'castle'
                    ? 'border-sky-400/70 bg-sky-950/90 text-sky-200'
                    : 'border-amber-400/70 bg-amber-950/90 text-amber-200'
              }`}
            >
              {activeFx.type === 'check' ? (
                <Flame className="h-3.5 w-3.5 text-rose-400" />
              ) : activeFx.type === 'castle' ? (
                <Shield className="h-3.5 w-3.5 text-sky-400" />
              ) : (
                <Swords className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span>{activeFx.title}</span>
            </div>
          )}

          {/* Promotion Modal Overlay */}
          {pendingPromotion && (
            <div className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-black/70 backdrop-blur-[2px] p-4">
              <div className="w-full max-w-xs rounded-2xl border border-amber-500/40 bg-[#161a23] p-5 shadow-2xl">
                <h3 className="text-center text-sm font-bold text-amber-300">
                  Promosi Pasukan Elit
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
                      className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-700/80 bg-[#0f1117] py-3 hover:border-amber-500/60 hover:bg-slate-800 transition-all cursor-pointer"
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
      </div>

      {/* Bottom Player Bar */}
      <div className={is3DBattle ? 'mt-2' : ''}>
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
          turnTimeLimit={turnTimeLimit}
          timeLeft={timeLeft}
          is3DBattle={is3DBattle}
        />
      </div>
    </div>
  );
}
