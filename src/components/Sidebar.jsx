import { useState } from 'react';
import {
  Bot,
  Check,
  Clock,
  Copy,
  Cpu,
  Flag,
  FlipVertical2,
  Globe,
  Link2,
  LogOut,
  PlusCircle,
  Sparkles,
  Trophy,
  Undo2,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import CapturedPieces from './CapturedPieces';
import MoveHistory from './MoveHistory';
import ExportPanel from './ExportPanel';
import LiveAnalysisPanel from './LiveAnalysisPanel';
import { buildInviteUrl } from '../hooks/useMultiplayer';

export default function Sidebar({
  turn,
  status,
  gameMode,
  onModeChange,
  aiDifficulty,
  onDifficultyChange,
  playerColor,
  onPlayerColorChange,
  isAiThinking,
  multiplayer,
  tournamentMatch,
  syncNotice,
  turnTimeLimit = 0,
  captured,
  history,
  fen,
  pgn,
  canUndo,
  onNewGame,
  onUndo,
  onFlipBoard,
  onBackToLobby,
  onBackToTournament,
  onResignTournament,
  liveAnalysis,
}) {
  const [copiedField, setCopiedField] = useState(null);

  const toneClasses = {
    emerald: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    rose: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
    amber: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    slate: 'border-slate-700/80 bg-[#14171f] text-slate-100',
  };

  const copyText = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const isOnline = gameMode === 'online';
  const isTournament = gameMode === 'tournament';
  const isCompetitiveOnline = isOnline || isTournament;
  const isOnlineConnected = multiplayer?.status === 'connected';
  const isOnlineDisconnected = multiplayer?.status === 'disconnected';
  const isMyOnlineTurn = isCompetitiveOnline && turn === playerColor;

  return (
    <aside className="w-full lg:w-[360px] xl:w-[380px] shrink-0 flex flex-col gap-3.5">
      {/* Turn & Game Status Card */}
      <div
        className={`rounded-xl border p-4 transition-colors ${
          toneClasses[status.tone] || toneClasses.slate
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-9 w-9 shrink-0 rounded-lg border-2 flex items-center justify-center shadow-inner ${
                turn === 'w'
                  ? 'bg-slate-100 border-slate-300 text-slate-900'
                  : 'bg-slate-900 border-slate-600 text-slate-100'
              }`}
              title={turn === 'w' ? 'Giliran Putih' : 'Giliran Hitam'}
            >
              <span className="text-lg leading-none">
                {turn === 'w' ? '♔' : '♚'}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight truncate">
                {isAiThinking ? 'Komputer sedang berpikir…' : status.title}
              </p>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                {isAiThinking
                  ? `AI (${
                      aiDifficulty === 'easy'
                        ? 'Mudah'
                        : aiDifficulty === 'hard'
                          ? 'Sulit'
                          : 'Sedang'
                    }) mengevaluasi langkah`
                  : isTournament && !status.isOver
                    ? tournamentMatch?.status === 'waiting'
                      ? 'Menunggu lawan bergabung ke meja…'
                      : isMyOnlineTurn
                        ? 'Giliran Anda melangkah'
                        : 'Menunggu langkah lawan…'
                    : isOnline && !status.isOver
                      ? isOnlineConnected
                        ? isMyOnlineTurn
                          ? 'Giliran Anda melangkah'
                          : 'Menunggu langkah lawan…'
                        : 'Koneksi lawan terputus'
                      : status.subtitle}
              </p>
            </div>
          </div>

          {isAiThinking ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 shrink-0">
              <Sparkles className="h-3 w-3 animate-pulse" />
              AI
            </span>
          ) : (
            <span className="rounded-full bg-slate-800/90 border border-slate-700/70 px-2.5 py-1 text-[11px] font-semibold text-slate-300 shrink-0">
              {status.badge}
            </span>
          )}
        </div>

        {syncNotice && (
          <div className="mt-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-300">
            {syncNotice}
          </div>
        )}
      </div>

      {/* Tournament Panel OR Online Room Panel OR Local/AI Mode Switcher */}
      {isTournament ? (
        <div className="rounded-xl border border-amber-500/35 bg-[#14171f] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 min-w-0">
              <Trophy className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {tournamentMatch?.tournamentName || 'Pertandingan Turnamen'}
              </span>
            </div>
            <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
              {tournamentMatch?.status === 'waiting'
                ? 'Menunggu'
                : status.isOver
                  ? 'Selesai'
                  : 'Live'}
            </span>
          </div>

          <div className="rounded-lg bg-[#0f1117] border border-slate-800/80 px-3 py-2 text-xs text-slate-300">
            <p className="font-semibold truncate">
              ♔ {tournamentMatch?.whiteName || '…'} vs ♚{' '}
              {tournamentMatch?.blackName || 'Menunggu lawan…'}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Anda bermain sebagai {playerColor === 'w' ? 'Putih' : 'Hitam'}
              {turnTimeLimit > 0 ? ` • ${turnTimeLimit} dtk/langkah` : ''}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBackToTournament}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#0f1117] py-1.5 text-xs font-medium text-slate-300 hover:border-amber-500/50 hover:text-amber-200 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Bagan / Klasemen</span>
            </button>
            {!status.isOver && tournamentMatch?.status === 'playing' && (
              <button
                type="button"
                onClick={onResignTournament}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer"
                title="Menyerah di pertandingan ini"
              >
                <Flag className="h-3.5 w-3.5" />
                <span>Menyerah</span>
              </button>
            )}
          </div>
        </div>
      ) : isOnline ? (
        <div className="rounded-xl border border-emerald-500/30 bg-[#14171f] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
              <span>Room Online</span>
            </div>
            {isOnlineConnected ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                <Wifi className="h-3 w-3" />
                Terhubung
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-400">
                <WifiOff className="h-3 w-3" />
                {isOnlineDisconnected ? 'Terputus' : 'Menunggu'}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg bg-[#0f1117] border border-slate-800/80 px-3 py-2">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                Kode Room • Anda: {playerColor === 'w' ? 'Putih' : 'Hitam'}
                {turnTimeLimit > 0 ? ` • ${turnTimeLimit} dtk` : ''}
              </p>
              <p className="font-mono-chess text-sm font-bold tracking-wider text-emerald-300">
                {multiplayer.roomCode}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyText(multiplayer.roomCode, 'code')}
                className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
                title="Salin kode Room"
              >
                {copiedField === 'code' ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>Kode</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  copyText(buildInviteUrl(multiplayer.roomCode), 'link')
                }
                className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer"
                title="Salin tautan undangan"
              >
                {copiedField === 'link' ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Link2 className="h-3 w-3" />
                )}
                <span>Link</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToLobby}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#0f1117] py-1.5 text-xs font-medium text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar Room &amp; Kembali ke Lobi</span>
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800/80 bg-[#14171f] p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#0e1015] p-1 border border-slate-800/70">
            <button
              type="button"
              onClick={() => onModeChange('local')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 px-2 text-xs font-semibold transition-all cursor-pointer ${
                gameMode === 'local'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>2 Pemain</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('ai')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 px-2 text-xs font-semibold transition-all cursor-pointer ${
                gameMode === 'ai'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              <span>Lawan AI</span>
            </button>
          </div>

          {gameMode === 'ai' && (
            <div className="space-y-2.5 pt-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Cpu className="h-3.5 w-3.5 text-emerald-400" />
                  Kesulitan
                </span>
                <div className="flex gap-1">
                  {[
                    { id: 'easy', label: 'Mudah' },
                    { id: 'medium', label: 'Sedang' },
                    { id: 'hard', label: 'Sulit' },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => onDifficultyChange(lvl.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        aiDifficulty === lvl.id
                          ? 'bg-slate-700 text-emerald-300 ring-1 ring-emerald-500/40'
                          : 'bg-[#0e1015] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">Bermain sebagai</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => onPlayerColorChange('w')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      playerColor === 'w'
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'bg-[#0e1015] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    ♔ Putih
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlayerColorChange('b')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      playerColor === 'b'
                        ? 'bg-slate-700 text-slate-100 font-semibold ring-1 ring-slate-500'
                        : 'bg-[#0e1015] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    ♚ Hitam
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Control Buttons: hide Reset & Undo during Online & Tournament matches */}
      {isCompetitiveOnline ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onFlipBoard}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#14171f] py-2.5 px-3 text-xs font-medium text-slate-200 hover:border-slate-600 hover:bg-slate-800/80 transition-all cursor-pointer"
          >
            <FlipVertical2 className="h-4 w-4 text-sky-400" />
            <span>Flip Board</span>
          </button>
          {turnTimeLimit > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#14171f] py-2.5 px-3 text-xs font-medium text-emerald-300 font-mono-chess">
              <Clock className="h-4 w-4 text-emerald-400" />
              <span>{turnTimeLimit} dtk/langkah</span>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onNewGame}
            className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-800 bg-[#14171f] py-2.5 px-2 text-xs font-medium text-slate-200 hover:border-emerald-500/50 hover:bg-slate-800/80 transition-all cursor-pointer"
          >
            <PlusCircle className="h-4 w-4 text-emerald-400" />
            <span>New Game</span>
          </button>

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo || isAiThinking}
            className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-800 bg-[#14171f] py-2.5 px-2 text-xs font-medium text-slate-200 hover:border-slate-600 hover:bg-slate-800/80 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            <Undo2 className="h-4 w-4 text-amber-400" />
            <span>Undo Move</span>
          </button>

          <button
            type="button"
            onClick={onFlipBoard}
            className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-800 bg-[#14171f] py-2.5 px-2 text-xs font-medium text-slate-200 hover:border-slate-600 hover:bg-slate-800/80 transition-all cursor-pointer"
          >
            <FlipVertical2 className="h-4 w-4 text-sky-400" />
            <span>Flip Board</span>
          </button>
        </div>
      )}

      {/* Live Move Analysis Panel (ONLY in AI Mode) */}
      {gameMode === 'ai' && liveAnalysis && (
        <LiveAnalysisPanel
          enabled={liveAnalysis.enabled}
          onToggleEnabled={liveAnalysis.onToggleEnabled}
          evalScore={liveAnalysis.evalScore}
          lastAnalysis={liveAnalysis.lastAnalysis}
          currentHint={liveAnalysis.currentHint}
          onRequestHint={liveAnalysis.onRequestHint}
          canRequestHint={liveAnalysis.canRequestHint}
          isCalculatingHint={liveAnalysis.isCalculatingHint}
          coachLevelLabel={liveAnalysis.coachLevelLabel}
          analysisStats={liveAnalysis.stats}
        />
      )}

      {/* Captured Pieces */}
      <CapturedPieces
        capturedByWhite={captured.capturedByWhite}
        capturedByBlack={captured.capturedByBlack}
        whiteAdvantage={captured.whiteAdvantage}
        blackAdvantage={captured.blackAdvantage}
      />

      {/* Move History */}
      <MoveHistory history={history} />

      {/* Export FEN / PGN */}
      <ExportPanel
        fen={fen}
        pgn={pgn}
        showLichessAnalysis={gameMode === 'ai'}
        hasMoves={history.length > 0}
      />
    </aside>
  );
}
