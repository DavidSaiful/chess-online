import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, FileCode2, LineChart } from 'lucide-react';

export function openLichessAnalysis(pgn, fen) {
  const cleanPgn = pgn?.trim();
  const url = cleanPgn
    ? `https://lichess.org/analysis/pgn/${encodeURIComponent(cleanPgn)}`
    : `https://lichess.org/analysis/${encodeURIComponent((fen || '').replace(/ /g, '_'))}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export default function ExportPanel({ fen, pgn, showLichessAnalysis = false, hasMoves = false }) {
  const [copiedType, setCopiedType] = useState(null);

  const handleCopy = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // Fallback for restricted clipboard environments
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1800);
    }
  };

  const handleDownloadPGN = () => {
    const content = pgn?.trim()
      ? pgn
      : `[Event "Grandmaster Dark Local Match"]\n[Date "${new Date().toISOString().slice(0, 10)}"]\n\n*`;
    const blob = new Blob([content], { type: 'application/x-chess-pgn;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess-game-${Date.now()}.pgn`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#14171f] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <FileCode2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>Export FEN / PGN</span>
        </div>
        <button
          type="button"
          onClick={handleDownloadPGN}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors cursor-pointer"
          title="Unduh file .pgn"
        >
          <Download className="h-3 w-3" />
          <span>.pgn</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => handleCopy(fen, 'fen')}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0f1117] px-3 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/50 hover:bg-slate-800/80 transition-all cursor-pointer"
        >
          {copiedType === 'fen' ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">FEN Disalin!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-slate-400" />
              <span>Copy FEN</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleCopy(pgn || '*', 'pgn')}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0f1117] px-3 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/50 hover:bg-slate-800/80 transition-all cursor-pointer"
        >
          {copiedType === 'pgn' ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">PGN Disalin!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-slate-400" />
              <span>Copy PGN</span>
            </>
          )}
        </button>
      </div>

      <div className="rounded-lg bg-[#0c0e13] border border-slate-800/70 px-2.5 py-1.5">
        <p className="truncate font-mono-chess text-[10px] text-slate-500" title={fen}>
          {fen}
        </p>
      </div>

      {showLichessAnalysis && (
        <button
          type="button"
          onClick={() => openLichessAnalysis(pgn, fen)}
          disabled={!hasMoves}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
          title="Buka langkah pertandingan ini di Analysis Board Lichess"
        >
          <LineChart className="h-3.5 w-3.5" />
          <span>Analisis di Lichess</span>
          <ExternalLink className="h-3 w-3 opacity-80" />
        </button>
      )}
    </div>
  );
}
