import { ExternalLink, Handshake, LineChart, RotateCcw, Trophy, X } from 'lucide-react';
import { openLichessAnalysis } from './ExportPanel';

export default function GameOverModal({
  status,
  onNewGame,
  onClose,
  showLichessAnalysis = false,
  pgn = '',
  fen = '',
  primaryActionLabel = 'Main Lagi',
}) {
  if (!status?.isOver) return null;

  const isDraw = status.winner === 'draw';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-sm rounded-2xl border border-slate-700/80 bg-[#161a23] p-6 shadow-2xl shadow-black/60 text-center">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3.5 top-3.5 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors cursor-pointer"
          aria-label="Tutup"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
            isDraw
              ? 'bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30'
              : 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30'
          }`}
        >
          {isDraw ? <Handshake className="h-7 w-7" /> : <Trophy className="h-7 w-7" />}
        </div>

        <h2 className="text-xl font-bold text-slate-100">{status.title}</h2>
        <p className="mt-1.5 text-sm text-slate-400">{status.subtitle}</p>

        <div className="mt-6 flex flex-col gap-2.5">
          {showLichessAnalysis && (
            <button
              type="button"
              onClick={() => openLichessAnalysis(pgn, fen)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer"
            >
              <LineChart className="h-4 w-4" />
              <span>Analisis di Lichess</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </button>
          )}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Lihat Papan
            </button>
            <button
              type="button"
              onClick={onNewGame}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{primaryActionLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
