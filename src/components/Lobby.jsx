import { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  Clock,
  Copy,
  Crown,
  Globe,
  Link2,
  Loader2,
  Radio,
  Sparkles,
  Trophy,
  Users,
  Wifi,
} from 'lucide-react';
import { buildInviteUrl } from '../hooks/useMultiplayer';

const TIME_OPTIONS = [
  { value: 5, label: '5 dtk' },
  { value: 10, label: '10 dtk' },
  { value: 15, label: '15 dtk' },
  { value: 0, label: 'Off' },
];

function TimeSelector({ value, onChange }) {
  return (
    <div className="grid grid-cols-4 gap-1">
      {TIME_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`rounded-lg py-1.5 text-[11px] font-medium transition-all cursor-pointer ${
            value === opt.value
              ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50 font-semibold'
              : 'bg-[#0e1015] text-slate-400 hover:text-slate-200'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export default function Lobby({
  initialJoinCode = '',
  aiDifficulty,
  onDifficultyChange,
  playerColor,
  onPlayerColorChange,
  onStartLocal,
  onStartAi,
  multiplayer,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onCancelOnline,
  onOpenTournament,
}) {
  const [joinInput, setJoinInput] = useState(initialJoinCode);
  const [hostColor, setHostColor] = useState('w');
  const [onlineTimeLimit, setOnlineTimeLimit] = useState(10);
  const [aiTimeLimit, setAiTimeLimit] = useState(0);
  const [localTimeLimit, setLocalTimeLimit] = useState(0);
  const [copiedField, setCopiedField] = useState(null);

  const isWaitingForOpponent =
    multiplayer.status === 'creating' || multiplayer.status === 'waiting';
  const isJoining = multiplayer.status === 'joining';

  const inviteUrl = multiplayer.roomCode
    ? buildInviteUrl(multiplayer.roomCode)
    : '';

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

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    onJoinOnlineRoom(joinInput);
  };

  return (
    <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
      <div className="w-full max-w-5xl space-y-8">
        {/* Hero Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Peer-to-Peer WebRTC • Tanpa Server Backend</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-100">
            Pilih Mode Permainan
          </h2>
          <p className="text-sm sm:text-base text-slate-400">
            Bermain catur melawan komputer AI, berdua di satu perangkat, atau
            tantang teman secara real-time di browser berbeda menggunakan kode
            Room.
          </p>
        </div>

        {/* Invite Banner when arriving via ?room=... link */}
        {initialJoinCode && !isWaitingForOpponent && (
          <div className="mx-auto max-w-xl rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <Link2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-200">
                  Undangan Room Terdeteksi
                </p>
                <p className="text-xs text-emerald-300/80">
                  Kode Room:{' '}
                  <span className="font-mono-chess font-bold">
                    {initialJoinCode}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onJoinOnlineRoom(initialJoinCode)}
              disabled={isJoining}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isJoining ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menghubungkan…</span>
                </>
              ) : (
                <>
                  <span>Gabung Sekarang</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        )}

        {/* Open Tournament Spotlight Banner */}
        <div className="rounded-2xl border border-amber-500/35 bg-gradient-to-r from-[#1a1814] via-[#171922] to-[#141920] p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl shadow-black/30">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/35">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h3 className="text-base sm:text-lg font-bold text-slate-100">
                  Open Turnamen Online
                </h3>
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                  Firebase Realtime DB
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Buat atau ikuti turnamen terbuka format <strong>Knockout Bracket</strong> maupun <strong>Arena Klasemen Poin</strong> hingga <strong>20 peserta</strong> secara real-time.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenTournament}
            className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
          >
            <Trophy className="h-4 w-4" />
            <span>Buka Turnamen</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Main vs AI */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#14171f] p-6 shadow-xl shadow-black/30 hover:border-slate-700 transition-colors">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                  <Bot className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                  Minimax AI
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Main vs AI
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Asah strategi Anda melawan mesin AI lokal dengan evaluasi
                  Minimax Alpha-Beta.
                </p>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Tingkat Kesulitan
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'easy', label: 'Mudah' },
                      { id: 'medium', label: 'Sedang' },
                      { id: 'hard', label: 'Sulit' },
                    ].map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => onDifficultyChange(lvl.id)}
                        className={`rounded-lg py-1.5 text-xs font-medium transition-all cursor-pointer ${
                          aiDifficulty === lvl.id
                            ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50'
                            : 'bg-[#0e1015] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Pilih Warna
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPlayerColorChange('w')}
                      className={`rounded-lg py-1.5 text-xs font-medium transition-all cursor-pointer ${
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
                      className={`rounded-lg py-1.5 text-xs font-medium transition-all cursor-pointer ${
                        playerColor === 'b'
                          ? 'bg-slate-700 text-slate-100 font-semibold ring-1 ring-slate-500'
                          : 'bg-[#0e1015] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      ♚ Hitam
                    </button>
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    <Clock className="h-3 w-3 text-emerald-400" />
                    <span>Waktu per Langkah</span>
                  </label>
                  <TimeSelector value={aiTimeLimit} onChange={setAiTimeLimit} />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartAi(aiTimeLimit)}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              <span>Mulai Lawan AI</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Card 2: Main 1 Perangkat */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#14171f] p-6 shadow-xl shadow-black/30 hover:border-slate-700 transition-colors">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
                  <Users className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                  Pass &amp; Play
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Main 1 Perangkat
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Bermain tatap muka bersama teman secara bergantian di satu
                  layar. Dilengkapi tombol Flip Board dan Undo Move.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-[#0f1117] p-3.5 space-y-2 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <Crown className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                  <span>Validasi aturan catur penuh (Rokade, En Passant, Promosi)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Crown className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                  <span>Export &amp; salin notasi FEN / PGN kapan saja</span>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  <Clock className="h-3 w-3 text-sky-400" />
                  <span>Waktu per Langkah</span>
                </label>
                <TimeSelector value={localTimeLimit} onChange={setLocalTimeLimit} />
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartLocal(localTimeLimit)}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-100 hover:border-sky-500/50 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <span>Mulai 2 Pemain Lokal</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Card 3: Buat / Gabung Room Online */}
          <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/35 bg-gradient-to-b from-[#161c24] to-[#13171f] p-6 shadow-xl shadow-emerald-950/20">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40">
                  <Globe className="h-5 w-5" />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <Wifi className="h-3 w-3" />
                  Online P2P
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Buat / Gabung Room Online
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Main real-time antar dua browser berbeda via PeerJS WebRTC.
                  Bagikan kode atau tautan Room ke teman Anda.
                </p>
              </div>

              {isWaitingForOpponent ? (
                /* Waiting Room Panel */
                <div className="rounded-xl border border-emerald-500/35 bg-[#0e1218] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                      <Radio className="h-3.5 w-3.5 animate-pulse" />
                      {multiplayer.status === 'creating'
                        ? 'Menyiapkan Room…'
                        : 'Menunggu lawan bergabung…'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {hostColor === 'w' ? '♔ Putih' : '♚ Hitam'} •{' '}
                      {onlineTimeLimit > 0 ? `${onlineTimeLimit} dtk` : 'Tanpa Waktu'}
                    </span>
                  </div>

                  <div className="rounded-lg bg-[#141923] border border-slate-700/80 px-3 py-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">
                        Kode Room
                      </p>
                      <p className="font-mono-chess text-lg font-bold tracking-widest text-emerald-300">
                        {multiplayer.roomCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(multiplayer.roomCode, 'code')}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {copiedField === 'code' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyText(inviteUrl, 'link')}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                  >
                    {copiedField === 'link' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Tautan Undangan Disalin!</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" />
                        <span>Salin Tautan Undangan</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onCancelOnline}
                    className="w-full rounded-lg py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    Batalkan Room
                  </button>
                </div>
              ) : (
                /* Create or Join Controls */
                <div className="space-y-3 pt-1">
                  {/* Host Color + Time Limit + Create */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Warna Host
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setHostColor('w')}
                          className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                            hostColor === 'w'
                              ? 'bg-slate-100 text-slate-900 font-semibold'
                              : 'bg-[#0e1015] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          ♔ Putih
                        </button>
                        <button
                          type="button"
                          onClick={() => setHostColor('b')}
                          className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                            hostColor === 'b'
                              ? 'bg-slate-700 text-slate-100 font-semibold'
                              : 'bg-[#0e1015] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          ♚ Hitam
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        <Clock className="h-3 w-3 text-emerald-400" />
                        <span>Waktu per Langkah</span>
                      </label>
                      <TimeSelector
                        value={onlineTimeLimit}
                        onChange={setOnlineTimeLimit}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onCreateOnlineRoom(hostColor, onlineTimeLimit)}
                      disabled={isJoining}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Globe className="h-4 w-4" />
                      <span>Buat Room Online</span>
                    </button>
                  </div>

                  {/* Divider */}
                  <div className="flex items-center gap-2 text-[11px] text-slate-600">
                    <div className="h-px flex-1 bg-slate-800" />
                    <span>atau gabung</span>
                    <div className="h-px flex-1 bg-slate-800" />
                  </div>

                  {/* Join Room Form */}
                  <form onSubmit={handleJoinSubmit} className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={joinInput}
                        onChange={(e) => setJoinInput(e.target.value)}
                        placeholder="Kode Room (cth: GM-4K9X2)"
                        className="min-w-0 flex-1 rounded-xl border border-slate-700/80 bg-[#0e1015] px-3 py-2 text-xs font-mono-chess text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isJoining || !joinInput.trim()}
                        className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        {isJoining ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <span>Gabung</span>
                        )}
                      </button>
                    </div>
                  </form>

                  {multiplayer.error && (
                    <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                      {multiplayer.error}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
