import { useState } from 'react';
import { CheckCircle2, Database, ExternalLink, Trash2, X } from 'lucide-react';
import {
  clearFirebaseConfig,
  getSavedFirebaseConfig,
  saveFirebaseConfig,
} from '../config/firebase';

export default function FirebaseConfigModal({ onClose, onSaved }) {
  const existing = getSavedFirebaseConfig();
  const [inputValue, setInputValue] = useState(
    existing?.databaseURL || ''
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await saveFirebaseConfig(inputValue);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan konfigurasi Firebase.');
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnect = async () => {
    await clearFirebaseConfig();
    onSaved?.();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#151922] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors cursor-pointer"
          aria-label="Tutup"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">
              Hubungkan Firebase Realtime Database
            </h3>
            <p className="text-xs text-slate-400">
              Gratis di Spark Plan — agar Open Turnamen bisa diikuti pemain dari seluruh internet
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-800 bg-[#0f1117] p-3.5 text-xs text-slate-300 space-y-1.5">
          <p className="font-semibold text-emerald-300">
            Cara Cepat (1 Menit):
          </p>
          <ol className="list-decimal list-inside space-y-1 text-slate-400">
            <li>
              Buka{' '}
              <a
                href="https://console.firebase.google.com/"
                target="_blank"
                rel="noreferrer"
                className="text-emerald-400 hover:underline inline-flex items-center gap-0.5"
              >
                Firebase Console <ExternalLink className="h-3 w-3" />
              </a>{' '}
              → buat project baru (gratis).
            </li>
            <li>
              Pilih menu <strong>Build → Realtime Database → Create Database</strong>.
            </li>
            <li>
              Pilih <strong>Start in test mode</strong> (agar peserta turnamen bisa membaca/menulis langkah real-time).
            </li>
            <li>
              Salin <strong>Database URL</strong> (contoh:{' '}
              <code className="text-emerald-300">https://chess-cup-default-rtdb.firebaseio.com</code>) dan tempel di bawah ini.
            </li>
          </ol>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Firebase Database URL (atau JSON firebaseConfig)
            </label>
            <textarea
              rows={3}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="https://nama-project-default-rtdb.asia-southeast1.firebasedatabase.app"
              className="w-full rounded-xl border border-slate-700 bg-[#0d0f14] px-3 py-2 text-xs font-mono-chess text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              required
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            {existing ? (
              <button
                type="button"
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Mode Demo Lokal</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-500">
                Saat ini: Mode Demo Lokal
              </span>
            )}

            <button
              type="submit"
              disabled={saving || !inputValue.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{saving ? 'Menyimpan…' : 'Simpan & Hubungkan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
