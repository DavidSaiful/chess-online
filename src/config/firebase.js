import { initializeApp, getApps, deleteApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const STORAGE_KEY = 'gm_chess_firebase_config_v1';

// Konfigurasi Firebase Realtime Database untuk Open Turnamen Online global:
const STATIC_FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'catur-online-22fbf.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://catur-online-22fbf-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'catur-online-22fbf',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

let cachedApp = null;
let cachedDb = null;

export function getSavedFirebaseConfig() {
  if (STATIC_FIREBASE_CONFIG.databaseURL) {
    return STATIC_FIREBASE_CONFIG;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.databaseURL) {
      return parsed;
    }
  } catch {
    // ignore malformed storage
  }
  return null;
}

export function isFirebaseConfigured() {
  const cfg = getSavedFirebaseConfig();
  return Boolean(cfg && cfg.databaseURL);
}

export function getDatabaseInstance() {
  const cfg = getSavedFirebaseConfig();
  if (!cfg || !cfg.databaseURL) return null;

  if (cachedDb) return cachedDb;

  try {
    const existing = getApps().find((a) => a.name === 'grandmaster-tournament');
    cachedApp = existing || initializeApp(cfg, 'grandmaster-tournament');
    cachedDb = getDatabase(cachedApp);
    return cachedDb;
  } catch (err) {
    console.error('Gagal menginisialisasi Firebase:', err);
    return null;
  }
}

export async function saveFirebaseConfig(configInput) {
  let cfg = configInput;
  if (typeof configInput === 'string') {
    const trimmed = configInput.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      cfg = { databaseURL: trimmed.replace(/\/+$/, '') };
    } else {
      cfg = JSON.parse(trimmed);
    }
  }

  if (!cfg || !cfg.databaseURL) {
    throw new Error('Config harus memiliki "databaseURL" (contoh: https://nama-project-default-rtdb.firebaseio.com).');
  }

  // Clean up previous Firebase app instance if any
  if (cachedApp) {
    try {
      await deleteApp(cachedApp);
    } catch {
      // ignore
    }
    cachedApp = null;
    cachedDb = null;
  }

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  }

  const db = getDatabaseInstance();
  if (!db) {
    throw new Error('Gagal menghubungkan ke Firebase Realtime Database. Periksa kembali databaseURL Anda.');
  }
  return cfg;
}

export async function clearFirebaseConfig() {
  if (cachedApp) {
    try {
      await deleteApp(cachedApp);
    } catch {
      // ignore
    }
    cachedApp = null;
    cachedDb = null;
  }
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}
