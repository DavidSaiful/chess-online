import { useEffect, useRef } from 'react';
import { History } from 'lucide-react';

export default function MoveHistory({ history }) {
  const scrollRef = useRef(null);

  // Pair moves into rows: [ [moveNum, whiteSan, blackSan], ... ]
  const movePairs = [];
  for (let i = 0; i < history.length; i += 2) {
    movePairs.push({
      number: Math.floor(i / 2) + 1,
      white: history[i],
      black: history[i + 1] || null,
    });
  }

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history.length]);

  return (
    <div className="flex flex-col rounded-xl border border-slate-800/80 bg-[#14171f] overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <History className="h-3.5 w-3.5 text-emerald-400" />
          <span>Riwayat Langkah</span>
        </div>
        <span className="text-[11px] text-slate-500 font-mono-chess">
          {history.length} ply
        </span>
      </div>

      <div
        ref={scrollRef}
        className="h-48 lg:h-56 overflow-y-auto px-2 py-1.5 font-mono-chess text-xs"
      >
        {movePairs.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-slate-500 px-4">
            <p className="text-xs font-sans">Belum ada langkah.</p>
            <p className="text-[11px] text-slate-600 font-sans mt-0.5">
              Klik atau seret bidak Putih untuk memulai.
            </p>
          </div>
        ) : (
          <table className="w-full border-collapse">
            <tbody>
              {movePairs.map((pair, idx) => {
                const isLastRow = idx === movePairs.length - 1;
                return (
                  <tr
                    key={pair.number}
                    className={`rounded transition-colors ${
                      idx % 2 === 0 ? 'bg-slate-900/35' : 'bg-transparent'
                    }`}
                  >
                    <td className="w-10 py-1.5 pl-2.5 pr-1 text-slate-500 select-none">
                      {pair.number}.
                    </td>
                    <td className="w-1/2 py-1.5 px-2">
                      <span
                        className={`inline-block rounded px-1.5 py-0.5 ${
                          isLastRow && !pair.black
                            ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                            : 'text-slate-200'
                        }`}
                      >
                        {pair.white.san}
                      </span>
                    </td>
                    <td className="w-1/2 py-1.5 px-2">
                      {pair.black ? (
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 ${
                            isLastRow
                              ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                              : 'text-slate-300'
                          }`}
                        >
                          {pair.black.san}
                        </span>
                      ) : (
                        <span className="text-slate-700">…</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
