import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Crown,
  Database,
  Flag,
  GitBranch,
  Info,
  Link2,
  Play,
  Plus,
  Swords,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  buildTournamentInviteUrl,
  createOrJoinArenaMatch,
  createTournament,
  finishArenaTournament,
  getDatabaseModeLabel,
  getPlayerProfile,
  joinTournament,
  savePlayerName,
  startBracketTournament,
  subscribeTournament,
  subscribeTournamentsList,
} from '../services/tournamentService';
import FirebaseConfigModal from './FirebaseConfigModal';

const TIME_OPTIONS = [
  { value: 5, label: '5 dtk' },
  { value: 10, label: '10 dtk' },
  { value: 15, label: '15 dtk' },
  { value: 0, label: 'Off' },
];

const CAPACITY_OPTIONS = [4, 6, 8, 10, 12, 16, 20];

const FORMAT_INFO = {
  bracket: {
    title: 'Sistem Gugur (Knockout Bracket)',
    summary:
      'Peserta diacak ke dalam bagan 1 vs 1. Pemenang langsung melaju ke babak berikutnya hingga Final, sedangkan yang kalah langsung gugur.',
    note: 'Cocok untuk turnamen resmi 4–20 peserta. Jika jumlah peserta tidak genap pangkat 2 (misal 6, 12, atau 20), peserta yang tersisa otomatis mendapat BYE ke babak berikutnya.',
  },
  arena: {
    title: 'Sistem Arena (Klasemen Poin)',
    summary:
      'Semua peserta bebas bertanding berkali-kali melawan siapa saja yang siap di meja. Menang +2 poin, Remis +1 poin, Kalah 0 poin.',
    note: 'Cocok untuk turnamen santai atau ramai-ramai (hingga 20 peserta). Peringkat #1 di Klasemen saat Host mengakhiri turnamen menjadi Juara.',
  },
};

function getRoundLabel(round, totalRounds) {
  const remaining = totalRounds - round;
  if (remaining === 0) return 'Final';
  if (remaining === 1) return 'Semifinal';
  if (remaining === 2) return 'Perempat Final';
  if (remaining === 3) return 'Babak 16 Besar';
  if (remaining === 4) return 'Babak 32 Besar';
  return `Babak ${round}`;
}

export default function TournamentHub({
  initialTournamentId = '',
  activeTournamentId,
  onSelectTournamentId,
  onEnterMatch,
  onBackToLobby,
}) {
  const [player, setPlayer] = useState(() => getPlayerProfile());
  const [nicknameInput, setNicknameInput] = useState(() => getPlayerProfile().name);
  const [dbModeVersion, setDbModeVersion] = useState(0);
  const [showFirebaseModal, setShowFirebaseModal] = useState(false);

  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState(null);

  // Create tournament form
  const [tName, setTName] = useState('');
  const [tFormat, setTFormat] = useState('bracket'); // 'bracket' | 'arena'
  const [tMaxPlayers, setTMaxPlayers] = useState(8);
  const [tTimeLimit, setTTimeLimit] = useState(10);

  // Join by code form
  const [joinCode, setJoinCode] = useState(initialTournamentId || '');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [copiedField, setCopiedField] = useState(null);
  const [busy, setBusy] = useState(false);

  const dbLabel = useMemo(() => getDatabaseModeLabel(), [dbModeVersion]);

  // Subscribe to list of all tournaments
  useEffect(() => {
    const unsub = subscribeTournamentsList((list) => {
      setTournaments(list);
    });
    return () => unsub?.();
  }, [dbModeVersion]);

  // Subscribe to currently selected tournament
  useEffect(() => {
    if (!activeTournamentId) {
      setSelectedTournament(null);
      return;
    }
    const unsub = subscribeTournament(activeTournamentId, (data) => {
      setSelectedTournament(data);
    });
    return () => unsub?.();
  }, [activeTournamentId, dbModeVersion]);

  // Auto-open tournament if arrived via ?tournament=TRN-XXXX
  useEffect(() => {
    if (initialTournamentId && !activeTournamentId) {
      onSelectTournamentId(initialTournamentId);
    }
  }, [initialTournamentId, activeTournamentId, onSelectTournamentId]);

  const handleSaveNickname = () => {
    const updated = savePlayerName(nicknameInput);
    setPlayer(updated);
    setNicknameInput(updated.name);
    setFeedback({ type: 'ok', text: `Nama pemain diperbarui menjadi "${updated.name}".` });
    setTimeout(() => setFeedback({ type: '', text: '' }), 2200);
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

  const handleCreateTournament = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const latestPlayer = savePlayerName(nicknameInput);
      setPlayer(latestPlayer);
      const created = await createTournament({
        name: tName || `Grandmaster Cup`,
        format: tFormat,
        maxPlayers: tMaxPlayers,
        turnTimeLimit: tTimeLimit,
        host: latestPlayer,
      });
      setTName('');
      onSelectTournamentId(created.id);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal membuat turnamen.' });
    } finally {
      setBusy(false);
    }
  };

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const latestPlayer = savePlayerName(nicknameInput);
      setPlayer(latestPlayer);
      const joined = await joinTournament(joinCode, latestPlayer);
      onSelectTournamentId(joined.id);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal bergabung turnamen.' });
    } finally {
      setBusy(false);
    }
  };

  const handleJoinSelected = async () => {
    if (!selectedTournament) return;
    setBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const latestPlayer = savePlayerName(nicknameInput);
      setPlayer(latestPlayer);
      await joinTournament(selectedTournament.id, latestPlayer);
      setFeedback({ type: 'ok', text: 'Berhasil mendaftar ke turnamen!' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal mendaftar.' });
    } finally {
      setBusy(false);
    }
  };

  const handleStartBracket = async () => {
    if (!selectedTournament) return;
    setBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      await startBracketTournament(selectedTournament.id);
      setFeedback({ type: 'ok', text: 'Bagan turnamen dimulai!' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal memulai turnamen.' });
    } finally {
      setBusy(false);
    }
  };

  const handleArenaPlay = async () => {
    if (!selectedTournament) return;
    setBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const latestPlayer = savePlayerName(nicknameInput);
      setPlayer(latestPlayer);
      await joinTournament(selectedTournament.id, latestPlayer);
      const match = await createOrJoinArenaMatch(selectedTournament.id, latestPlayer);
      onEnterMatch(selectedTournament, match, latestPlayer);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal membuka meja Arena.' });
    } finally {
      setBusy(false);
    }
  };

  const handleFinishArena = async () => {
    if (!selectedTournament) return;
    setBusy(true);
    try {
      await finishArenaTournament(selectedTournament.id);
    } finally {
      setBusy(false);
    }
  };

  // Derived tournament data
  const playersList = useMemo(() => {
    if (!selectedTournament?.players) return [];
    return Object.values(selectedTournament.players).sort(
      (a, b) =>
        (b.points || 0) - (a.points || 0) ||
        (b.wins || 0) - (a.wins || 0) ||
        (a.joinedAt || 0) - (b.joinedAt || 0)
    );
  }, [selectedTournament]);

  const matchesList = useMemo(() => {
    if (!selectedTournament?.matches) return [];
    return Object.values(selectedTournament.matches).sort(
      (a, b) => (a.round || 1) - (b.round || 1) || (a.slot || 0) - (b.slot || 0)
    );
  }, [selectedTournament]);

  const bracketRounds = useMemo(() => {
    if (!selectedTournament || selectedTournament.format !== 'bracket') return [];
    const grouped = new Map();
    for (const m of matchesList) {
      if (!grouped.has(m.round)) grouped.set(m.round, []);
      grouped.get(m.round).push(m);
    }
    return Array.from(grouped.entries()).sort((a, b) => a[0] - b[0]);
  }, [selectedTournament, matchesList]);

  const isRegistered = Boolean(selectedTournament?.players?.[player.id]);
  const isHost = selectedTournament?.hostId === player.id;

  return (
    <div className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      {/* Top Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-[#14171f] p-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (activeTournamentId) {
                onSelectTournamentId('');
              } else {
                onBackToLobby();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0e1015] px-3 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/50 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{activeTournamentId ? 'Daftar Turnamen' : 'Lobi'}</span>
          </button>

          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-400" />
              <span>Open Turnamen Online</span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Sistem Gugur (Bracket) &amp; Arena Klasemen • Real-Time Database
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Nickname input */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0e1015] px-2.5 py-1.5">
            <UserCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <input
              type="text"
              value={nicknameInput}
              onChange={(e) => setNicknameInput(e.target.value)}
              onBlur={handleSaveNickname}
              placeholder="Nama Anda"
              maxLength={20}
              className="w-28 sm:w-36 bg-transparent text-xs font-medium text-slate-100 focus:outline-none"
            />
          </div>

          {/* Database status & Firebase config button */}
          <button
            type="button"
            onClick={() => setShowFirebaseModal(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              dbLabel === 'Firebase Cloud'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            <span>{dbLabel}</span>
          </button>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* VIEW 1: Tournament Directory & Creation */}
      {!activeTournamentId ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Tournament Card */}
          <form
            onSubmit={handleCreateTournament}
            className="lg:col-span-5 rounded-2xl border border-slate-800/90 bg-[#14171f] p-5 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Plus className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">
                  Buat Open Turnamen Baru
                </h3>
                <p className="text-[11px] text-slate-400">
                  Bagikan kode/tautan agar peserta lain bisa mendaftar
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Nama Turnamen
                </label>
                <input
                  type="text"
                  value={tName}
                  onChange={(e) => setTName(e.target.value)}
                  placeholder="Contoh: Grandmaster Open Cup #1"
                  maxLength={40}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#0e1015] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Format Turnamen
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTFormat('bracket')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 px-2 text-xs font-semibold transition-all cursor-pointer ${
                      tFormat === 'bracket'
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-[#0e1015] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    <span>Bracket (Gugur)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTFormat('arena')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 px-2 text-xs font-semibold transition-all cursor-pointer ${
                      tFormat === 'arena'
                        ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                        : 'border-slate-800 bg-[#0e1015] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    <span>Arena (Poin)</span>
                  </button>
                </div>
              </div>

              {/* Format explanation box */}
              <div
                className={`rounded-xl border p-3 text-xs space-y-1 ${
                  tFormat === 'bracket'
                    ? 'border-emerald-500/30 bg-emerald-500/5 text-slate-300'
                    : 'border-amber-500/30 bg-amber-500/5 text-slate-300'
                }`}
              >
                <p
                  className={`font-semibold flex items-center gap-1.5 ${
                    tFormat === 'bracket' ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  <span>{FORMAT_INFO[tFormat].title}</span>
                </p>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  {FORMAT_INFO[tFormat].summary}
                </p>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {FORMAT_INFO[tFormat].note}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Kapasitas Peserta
                  </label>
                  <span className="text-[11px] font-mono-chess font-semibold text-emerald-300">
                    Maks. {tMaxPlayers} Pemain
                  </span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-1.5">
                  {CAPACITY_OPTIONS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setTMaxPlayers(n)}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        tMaxPlayers === n
                          ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50'
                          : 'bg-[#0e1015] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  <Clock className="h-3 w-3 text-emerald-400" />
                  <span>Waktu per Langkah</span>
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {TIME_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTTimeLimit(opt.value)}
                      className={`rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        tTimeLimit === opt.value
                          ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50 font-semibold'
                          : 'bg-[#0e1015] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Trophy className="h-4 w-4" />
              <span>{busy ? 'Membuat…' : 'Buat Open Turnamen'}</span>
            </button>
          </form>

          {/* Right Column: Join by Code + Open Tournaments List */}
          <div className="lg:col-span-7 space-y-4">
            <form
              onSubmit={handleJoinByCode}
              className="rounded-2xl border border-slate-800/90 bg-[#14171f] p-4 flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Masukkan Kode Turnamen (cth: TRN-8K2P) atau Link"
                className="flex-1 rounded-xl border border-slate-700/80 bg-[#0e1015] px-3.5 py-2 text-xs font-mono-chess text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || !joinCode.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <span>Gabung Turnamen</span>
              </button>
            </form>

            <div className="rounded-2xl border border-slate-800/90 bg-[#14171f] overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Daftar Open Turnamen ({tournaments.length})
                </h3>
                <span className="text-[11px] text-slate-500">
                  Update Real-Time
                </span>
              </div>

              {tournaments.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <Trophy className="h-8 w-8 text-slate-700 mx-auto" />
                  <p className="text-sm font-medium text-slate-400">
                    Belum ada turnamen yang dibuat.
                  </p>
                  <p className="text-xs text-slate-500">
                    Buat turnamen pertama Anda di panel sebelah kiri!
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-800/70">
                  {tournaments.map((t) => {
                    const count = Object.keys(t.players || {}).length;
                    return (
                      <div
                        key={t.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-slate-800/30 transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-100 truncate">
                              {t.name}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                t.format === 'bracket'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-amber-500/15 text-amber-300'
                              }`}
                            >
                              {t.format === 'bracket' ? 'Bracket' : 'Arena'}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                t.status === 'finished'
                                  ? 'bg-slate-700 text-slate-300'
                                  : t.status === 'active'
                                    ? 'bg-sky-500/15 text-sky-300'
                                    : 'bg-emerald-500/20 text-emerald-300'
                              }`}
                            >
                              {t.status === 'finished'
                                ? 'Selesai'
                                : t.status === 'active'
                                  ? 'Berlangsung'
                                  : 'Pendaftaran'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                            <span className="font-mono-chess text-slate-300">
                              {t.id}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {count}/{t.maxPlayers || 20} peserta
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {t.turnTimeLimit > 0
                                ? `${t.turnTimeLimit} dtk`
                                : 'Tanpa Waktu'}
                            </span>
                            <span>Host: {t.hostName}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectTournamentId(t.id)}
                          className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-emerald-500 hover:text-slate-950 transition-colors cursor-pointer"
                        >
                          <span>Buka</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : !selectedTournament ? (
        <div className="rounded-2xl border border-slate-800 bg-[#14171f] p-10 text-center space-y-3">
          <p className="text-sm text-slate-300">
            Turnamen <span className="font-mono-chess text-emerald-300">{activeTournamentId}</span> tidak ditemukan.
          </p>
          <button
            type="button"
            onClick={() => onSelectTournamentId('')}
            className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            Kembali ke Daftar Turnamen
          </button>
        </div>
      ) : (
        /* VIEW 2: Active Tournament Detail (Bracket or Arena) */
        <div className="space-y-5">
          {/* Tournament Info Banner */}
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-[#141923] to-[#13171f] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold text-slate-100">
                  {selectedTournament.name}
                </h3>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  {selectedTournament.format === 'bracket'
                    ? 'Sistem Gugur (Bracket)'
                    : 'Sistem Arena (Klasemen)'}
                </span>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-mono-chess text-slate-300">
                  {selectedTournament.turnTimeLimit > 0
                    ? `${selectedTournament.turnTimeLimit} dtk/langkah`
                    : 'Tanpa Waktu'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Kode:{' '}
                <span className="font-mono-chess font-bold text-emerald-300">
                  {selectedTournament.id}
                </span>{' '}
                • Host: {selectedTournament.hostName} • {playersList.length} peserta
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyText(selectedTournament.id, 'code')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0e1015] px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 cursor-pointer"
              >
                {copiedField === 'code' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedField === 'code' ? 'Kode Disalin' : 'Salin Kode'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  copyText(buildTournamentInviteUrl(selectedTournament.id), 'link')
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
              >
                {copiedField === 'link' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                <span>{copiedField === 'link' ? 'Link Disalin!' : 'Bagikan Link'}</span>
              </button>

              {!isRegistered && selectedTournament.status !== 'finished' && (
                <button
                  type="button"
                  onClick={handleJoinSelected}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Gabung Turnamen</span>
                </button>
              )}
            </div>
          </div>

          {/* Champion Banner */}
          {selectedTournament.status === 'finished' && selectedTournament.winner && (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 flex items-center justify-center gap-3 text-center">
              <Crown className="h-7 w-7 text-amber-400 shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Juara Turnamen
                </p>
                <p className="text-xl font-bold text-slate-100">
                  {selectedTournament.winner.name}
                </p>
              </div>
            </div>
          )}

          {/* BRACKET FORMAT VIEW */}
          {selectedTournament.format === 'bracket' ? (
            selectedTournament.status === 'open' ? (
              <div className="rounded-2xl border border-slate-800/90 bg-[#14171f] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-100">
                      Peserta Terdaftar ({playersList.length}/{selectedTournament.maxPlayers})
                    </h4>
                    <p className="text-xs text-slate-400">
                      Bagikan link turnamen ke teman. Host dapat memulai turnamen setelah minimal 2 peserta bergabung.
                    </p>
                  </div>
                  {isHost && (
                    <button
                      type="button"
                      onClick={handleStartBracket}
                      disabled={busy || playersList.length < 2}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
                    >
                      <Play className="h-4 w-4" />
                      <span>Mulai Turnamen &amp; Acak Bagan</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {playersList.map((p, idx) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-slate-800 bg-[#0e1015] px-3 py-2.5 flex items-center gap-2"
                    >
                      <span className="text-xs font-mono-chess text-slate-500">
                        #{idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-slate-200 truncate">
                        {p.name}
                      </span>
                      {p.id === selectedTournament.hostId && (
                        <span className="ml-auto rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                          Host
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Visual Knockout Bracket Grid */
              <div className="overflow-x-auto pb-2">
                <div className="flex gap-5 min-w-max">
                  {bracketRounds.map(([roundNum, roundMatches]) => (
                    <div key={roundNum} className="w-72 space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 px-1">
                        {getRoundLabel(
                          roundNum,
                          selectedTournament.totalRounds || bracketRounds.length
                        )}
                      </h4>
                      <div className="space-y-3">
                        {roundMatches.map((m) => {
                          const isMyMatch =
                            m.whiteId === player.id || m.blackId === player.id;
                          const canPlay = isMyMatch && m.status === 'playing';
                          return (
                            <div
                              key={m.id}
                              className={`rounded-xl border p-3.5 space-y-2.5 ${
                                canPlay
                                  ? 'border-emerald-500/60 bg-emerald-950/20'
                                  : 'border-slate-800 bg-[#14171f]'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider">
                                <span className="text-slate-500 font-mono-chess">
                                  Meja {m.slot + 1}
                                </span>
                                <span
                                  className={`font-semibold ${
                                    m.status === 'playing'
                                      ? 'text-emerald-400'
                                      : m.status === 'finished'
                                        ? 'text-slate-400'
                                        : 'text-slate-500'
                                  }`}
                                >
                                  {m.endReason === 'bye'
                                    ? 'BYE'
                                    : m.status === 'playing'
                                      ? 'Berlangsung'
                                      : m.status === 'finished'
                                        ? 'Selesai'
                                        : 'Menunggu'}
                                </span>
                              </div>

                              <div className="space-y-1.5">
                                <div
                                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                                    m.winner === 'w'
                                      ? 'bg-emerald-500/15 text-emerald-300 font-bold'
                                      : 'bg-[#0e1015] text-slate-200'
                                  }`}
                                >
                                  <span className="truncate">
                                    ♔ {m.whiteName || 'Menunggu pemenang…'}
                                  </span>
                                  {m.winner === 'w' && <Trophy className="h-3 w-3 shrink-0" />}
                                </div>
                                <div
                                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                                    m.winner === 'b'
                                      ? 'bg-emerald-500/15 text-emerald-300 font-bold'
                                      : 'bg-[#0e1015] text-slate-300'
                                  }`}
                                >
                                  <span className="truncate">
                                    ♚ {m.blackName || (m.endReason === 'bye' ? '— BYE —' : 'Menunggu pemenang…')}
                                  </span>
                                  {m.winner === 'b' && <Trophy className="h-3 w-3 shrink-0" />}
                                </div>
                              </div>

                              {canPlay && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onEnterMatch(selectedTournament, m, player)
                                  }
                                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
                                >
                                  <Swords className="h-3.5 w-3.5" />
                                  <span>Mainkan Pertandingan</span>
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          ) : (
            /* ARENA FORMAT VIEW (Leaderboard + Match Tables) */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Leaderboard */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-800/90 bg-[#14171f] overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Trophy className="h-3.5 w-3.5" />
                    <span>Klasemen Arena (Menang +2 • Remis +1)</span>
                  </h4>
                  {isHost && selectedTournament.status !== 'finished' && (
                    <button
                      type="button"
                      onClick={handleFinishArena}
                      disabled={busy}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Flag className="h-3 w-3" />
                      <span>Akhiri Turnamen</span>
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800/80 bg-[#0e1015] text-[11px] uppercase text-slate-500">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Pemain</th>
                        <th className="py-2.5 px-2 text-center">M</th>
                        <th className="py-2.5 px-2 text-center">S</th>
                        <th className="py-2.5 px-2 text-center">K</th>
                        <th className="py-2.5 px-3 text-right">Poin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {playersList.map((p, idx) => (
                        <tr
                          key={p.id}
                          className={
                            p.id === player.id ? 'bg-emerald-500/10' : ''
                          }
                        >
                          <td className="py-2.5 px-3 font-mono-chess font-bold text-slate-400">
                            {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-200">
                            {p.name}
                            {p.id === player.id && (
                              <span className="ml-1.5 text-[10px] text-emerald-400">
                                (Anda)
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-center text-emerald-400 font-mono-chess">
                            {p.wins || 0}
                          </td>
                          <td className="py-2.5 px-2 text-center text-amber-300 font-mono-chess">
                            {p.draws || 0}
                          </td>
                          <td className="py-2.5 px-2 text-center text-rose-400 font-mono-chess">
                            {p.losses || 0}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-chess font-bold text-slate-100">
                            {p.points || 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Arena Matchmaking & Tables */}
              <div className="lg:col-span-5 space-y-4">
                {selectedTournament.status !== 'finished' && (
                  <div className="rounded-2xl border border-emerald-500/35 bg-[#14171f] p-4 space-y-3">
                    <h4 className="text-sm font-bold text-slate-100">
                      Siap Bertanding?
                    </h4>
                    <p className="text-xs text-slate-400">
                      Klik tombol di bawah untuk langsung dipasangkan dengan lawan yang sedang menunggu, atau membuka meja pertandingan baru.
                    </p>
                    <button
                      type="button"
                      onClick={handleArenaPlay}
                      disabled={busy}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Swords className="h-4 w-4" />
                      <span>Cari Lawan / Mulai Pertandingan</span>
                    </button>
                  </div>
                )}

                <div className="rounded-2xl border border-slate-800/90 bg-[#14171f] overflow-hidden">
                  <div className="border-b border-slate-800 px-4 py-2.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Meja Pertandingan ({matchesList.length})
                    </h4>
                  </div>
                  <div className="divide-y divide-slate-800/60 max-h-72 overflow-y-auto">
                    {matchesList.length === 0 ? (
                      <p className="p-6 text-center text-xs text-slate-500">
                        Belum ada pertandingan di Arena ini.
                      </p>
                    ) : (
                      [...matchesList].reverse().map((m) => {
                        const isMine =
                          m.whiteId === player.id || m.blackId === player.id;
                        const canOpen =
                          (isMine && m.status !== 'finished') ||
                          (m.status === 'waiting' && m.whiteId !== player.id);
                        return (
                          <div
                            key={m.id}
                            className="p-3 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-200 truncate">
                                ♔ {m.whiteName} vs ♚{' '}
                                {m.blackName || 'Menunggu lawan…'}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {m.status === 'finished'
                                  ? m.winner === 'draw'
                                    ? 'Hasil: Remis'
                                    : `Pemenang: ${m.winner === 'w' ? m.whiteName : m.blackName}`
                                  : m.status === 'waiting'
                                    ? 'Menunggu penantang'
                                    : 'Sedang berlangsung'}
                              </p>
                            </div>
                            {canOpen && selectedTournament.status !== 'finished' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (m.status === 'waiting' && !isMine) {
                                    await handleArenaPlay();
                                  } else {
                                    onEnterMatch(selectedTournament, m, player);
                                  }
                                }}
                                className="shrink-0 rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                              >
                                {isMine ? 'Masuk' : 'Tantang'}
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {showFirebaseModal && (
        <FirebaseConfigModal
          onClose={() => setShowFirebaseModal(false)}
          onSaved={() => setDbModeVersion((v) => v + 1)}
        />
      )}
    </div>
  );
}
