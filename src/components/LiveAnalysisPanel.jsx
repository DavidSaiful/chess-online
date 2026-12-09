import {
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

const QUALITY_STYLES = {
  emerald: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  sky: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  amber: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  orange: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
  rose: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

export function formatEvalLabel(evalScore) {
  if (evalScore >= 9000) return 'Putih Skakmat';
  if (evalScore <= -9000) return 'Hitam Skakmat';
  const pawns = evalScore / 100;
  if (Math.abs(pawns) < 0.25) return 'Seimbang (0.0)';
  if (pawns > 0) return `Putih unggul +${pawns.toFixed(1)}`;
  return `Hitam unggul +${Math.abs(pawns).toFixed(1)}`;
}

export function getWhiteEvalPercent(evalScore) {
  if (evalScore >= 9000) return 96;
  if (evalScore <= -9000) return 4;
  // Smooth sigmoid-like clamp between -800 and +800 cp
  const clamped = Math.max(-800, Math.min(800, evalScore));
  return Math.round(50 + (clamped / 800) * 44);
}

export default function LiveAnalysisPanel({
  enabled,
  onToggleEnabled,
  evalScore,
  lastAnalysis,
  currentHint,
  onRequestHint,
  canRequestHint,
  isCalculatingHint = false,
  coachLevelLabel = 'Level Sulit',
  analysisStats,
}) {
  const whitePercent = getWhiteEvalPercent(evalScore);
  const evalLabel = formatEvalLabel(evalScore);

  return (
    <div className="rounded-xl border border-emerald-500/30 bg-[#14171f] p-3.5 space-y-3">
      {/* Header + Toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>Analisa Langkah Langsung</span>
          </div>
          <p className="text-[10px] text-emerald-400/90 font-medium mt-0.5">
            Mesin Saran: {coachLevelLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleEnabled}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
            enabled
              ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
              : 'bg-slate-800 text-slate-400 hover:text-slate-200'
          }`}
          title="Tampilkan atau sembunyikan panah analisa di papan"
        >
          {enabled ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
          <span>{enabled ? 'Panah Aktif' : 'Panah Mati'}</span>
        </button>
      </div>

      {/* Live Evaluation Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-400">Evaluasi Posisi</span>
          <span className="font-mono-chess font-semibold text-slate-200">
            {evalLabel}
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800 border border-slate-700/80 flex">
          <div
            className="h-full bg-slate-100 transition-all duration-300"
            style={{ width: `${whitePercent}%` }}
          />
          <div className="h-full flex-1 bg-slate-900" />
        </div>
      </div>

      {/* Current Turn Hint Button */}
      <button
        type="button"
        onClick={onRequestHint}
        disabled={!canRequestHint || isCalculatingHint}
        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
      >
        {isCalculatingHint ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Menghitung Saran {coachLevelLabel}…</span>
          </>
        ) : (
          <>
            <Lightbulb className="h-3.5 w-3.5" />
            <span>Saran {coachLevelLabel} di Papan</span>
          </>
        )}
      </button>

      {/* Hint Explanation Box */}
      {currentHint && (
        <div className="rounded-lg border border-sky-500/35 bg-sky-500/10 p-2.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-sky-300">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              Saran Panah Biru di Papan
            </span>
            <span className="font-mono-chess rounded bg-sky-500/20 px-1.5 py-0.5">
              {currentHint.san}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-200">
            {currentHint.explanation}
          </p>
        </div>
      )}

      {/* Last Player Move Analysis Card */}
      {lastAnalysis ? (
        <div className="rounded-lg border border-slate-800 bg-[#0f1117] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono-chess font-bold text-slate-100">
              Langkah Anda: {lastAnalysis.san}
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                QUALITY_STYLES[lastAnalysis.quality.tone] || QUALITY_STYLES.sky
              }`}
            >
              {lastAnalysis.quality.symbol} {lastAnalysis.quality.label}
            </span>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-300">
            {lastAnalysis.feedback}
          </p>

          {lastAnalysis.suggestion && (
            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-2 space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Panah Hijau • Alternatif Lebih Kuat ({lastAnalysis.suggestion.san})
              </p>
              <p className="text-[11px] leading-relaxed text-emerald-100/90">
                {lastAnalysis.suggestion.reason}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-slate-800/80 bg-[#0f1117] p-3 text-[11px] text-slate-400 leading-relaxed">
          Jalankan langkah pertama Anda — sistem akan langsung menilai kualitas langkah, menampilkan panah koreksi di papan, dan memberi penjelasan otomatis.
        </div>
      )}

      {/* Mini Quality Summary */}
      {analysisStats.total > 0 && (
        <div className="grid grid-cols-4 gap-1.5 pt-0.5 text-center">
          <div className="rounded-lg bg-[#0f1117] border border-slate-800/70 py-1.5 px-1">
            <p className="text-xs font-mono-chess font-bold text-emerald-400">
              {analysisStats.best}
            </p>
            <p className="text-[9px] text-slate-500 uppercase">Terbaik</p>
          </div>
          <div className="rounded-lg bg-[#0f1117] border border-slate-800/70 py-1.5 px-1">
            <p className="text-xs font-mono-chess font-bold text-sky-400">
              {analysisStats.good}
            </p>
            <p className="text-[9px] text-slate-500 uppercase">Bagus</p>
          </div>
          <div className="rounded-lg bg-[#0f1117] border border-slate-800/70 py-1.5 px-1">
            <p className="text-xs font-mono-chess font-bold text-amber-400">
              {analysisStats.inaccuracy + analysisStats.mistake}
            </p>
            <p className="text-[9px] text-slate-500 uppercase">Salah</p>
          </div>
          <div className="rounded-lg bg-[#0f1117] border border-slate-800/70 py-1.5 px-1">
            <p className="text-xs font-mono-chess font-bold text-rose-400">
              {analysisStats.blunder}
            </p>
            <p className="text-[9px] text-slate-500 uppercase">Blunder</p>
          </div>
        </div>
      )}
    </div>
  );
}
