import { PIECE_UNICODE } from '../utils/chessHelpers';

export default function CapturedPieces({
  capturedByWhite,
  capturedByBlack,
  whiteAdvantage,
  blackAdvantage,
}) {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#14171f] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        <span>Bidak Termakan</span>
        <span className="text-slate-500">Material</span>
      </div>

      {/* Captured by White (black pieces) */}
      <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0f1117] px-3 py-2 border border-slate-800/60">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-slate-100 ring-2 ring-slate-600/50" />
          <div className="flex flex-wrap items-center gap-0.5 text-lg leading-none min-h-[20px]">
            {capturedByWhite.length > 0 ? (
              capturedByWhite.map((piece, idx) => (
                <span
                  key={`w-${piece}-${idx}`}
                  className="text-slate-300 drop-shadow-sm"
                  title={`Hitam (${piece.toUpperCase()})`}
                >
                  {PIECE_UNICODE.b[piece]}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-600 italic">Belum ada</span>
            )}
          </div>
        </div>
        {whiteAdvantage > 0 && (
          <span className="shrink-0 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-xs font-semibold text-emerald-400 font-mono-chess">
            +{whiteAdvantage}
          </span>
        )}
      </div>

      {/* Captured by Black (white pieces) */}
      <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0f1117] px-3 py-2 border border-slate-800/60">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-slate-800 ring-2 ring-slate-500/70" />
          <div className="flex flex-wrap items-center gap-0.5 text-lg leading-none min-h-[20px]">
            {capturedByBlack.length > 0 ? (
              capturedByBlack.map((piece, idx) => (
                <span
                  key={`b-${piece}-${idx}`}
                  className="text-slate-200 drop-shadow-sm"
                  title={`Putih (${piece.toUpperCase()})`}
                >
                  {PIECE_UNICODE.w[piece]}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-600 italic">Belum ada</span>
            )}
          </div>
        </div>
        {blackAdvantage > 0 && (
          <span className="shrink-0 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-xs font-semibold text-emerald-400 font-mono-chess">
            +{blackAdvantage}
          </span>
        )}
      </div>
    </div>
  );
}
