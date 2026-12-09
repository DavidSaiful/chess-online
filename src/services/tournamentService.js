import { ref, get, set, update, onValue } from 'firebase/database';
import { getDatabaseInstance, isFirebaseConfigured } from '../config/firebase';

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const PLAYER_STORAGE_KEY = 'gm_chess_player_profile_v1';
const LOCAL_DB_KEY = 'gm_chess_local_tournaments_v1';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const broadcastChannel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('gm_chess_tournaments_sync')
    : null;

const localListeners = new Set();

function notifyLocalChange() {
  for (const fn of localListeners) {
    try {
      fn();
    } catch {
      // ignore
    }
  }
  if (broadcastChannel) {
    broadcastChannel.postMessage({ type: 'refresh', ts: Date.now() });
  }
}

if (broadcastChannel) {
  broadcastChannel.onmessage = () => {
    for (const fn of localListeners) {
      try {
        fn();
      } catch {
        // ignore
      }
    }
  };
}

function readLocalDb() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_DB_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalDb(data) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(data));
  notifyLocalChange();
}

function randomCode(len = 4) {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function getPlayerProfile() {
  if (typeof window === 'undefined') {
    return { id: 'plr-guest', name: 'Pemain' };
  }
  try {
    const raw = window.localStorage.getItem(PLAYER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.id) return parsed;
    }
  } catch {
    // ignore
  }
  const profile = {
    id: `plr-${randomCode(6).toLowerCase()}`,
    name: `Pemain-${randomCode(3)}`,
  };
  window.localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(profile));
  return profile;
}

export function savePlayerName(name) {
  const current = getPlayerProfile();
  const updated = { ...current, name: name.trim() || current.name };
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function buildTournamentInviteUrl(tournamentId) {
  if (typeof window === 'undefined' || !tournamentId) return '';
  const url = new URL(window.location.href);
  url.searchParams.delete('room');
  url.searchParams.set('tournament', tournamentId);
  return url.toString();
}

export function normalizeTournamentId(raw) {
  if (!raw) return '';
  let text = raw.trim();
  try {
    if (text.includes('tournament=')) {
      const url = new URL(text);
      const param = url.searchParams.get('tournament');
      if (param) text = param;
    }
  } catch {
    const match = text.match(/tournament=([A-Za-z0-9-]+)/i);
    if (match) text = match[1];
  }
  text = text.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (text && !text.startsWith('TRN-') && text.length === 4) {
    text = `TRN-${text}`;
  }
  return text;
}

export function getDatabaseModeLabel() {
  return isFirebaseConfigured() ? 'Firebase Cloud' : 'Demo Lokal';
}

// ============================================================================
// Subscriptions
// ============================================================================

export function subscribeTournamentsList(callback) {
  const db = getDatabaseInstance();
  if (db) {
    const listRef = ref(db, 'tournaments');
    return onValue(listRef, (snapshot) => {
      const val = snapshot.val() || {};
      const list = Object.values(val).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(list);
    });
  }

  // Local fallback
  const emit = () => {
    const all = readLocalDb();
    const list = Object.values(all).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(list);
  };
  emit();
  localListeners.add(emit);
  const onStorage = (e) => {
    if (e.key === LOCAL_DB_KEY) emit();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    localListeners.delete(emit);
    window.removeEventListener('storage', onStorage);
  };
}

export function subscribeTournament(tournamentId, callback) {
  if (!tournamentId) return () => {};
  const db = getDatabaseInstance();
  if (db) {
    const tRef = ref(db, `tournaments/${tournamentId}`);
    return onValue(tRef, (snapshot) => {
      callback(snapshot.val() || null);
    });
  }

  const emit = () => {
    const all = readLocalDb();
    callback(all[tournamentId] || null);
  };
  emit();
  localListeners.add(emit);
  const onStorage = (e) => {
    if (e.key === LOCAL_DB_KEY) emit();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    localListeners.delete(emit);
    window.removeEventListener('storage', onStorage);
  };
}

export function subscribeMatch(tournamentId, matchId, callback) {
  if (!tournamentId || !matchId) return () => {};
  const db = getDatabaseInstance();
  if (db) {
    const mRef = ref(db, `tournaments/${tournamentId}/matches/${matchId}`);
    return onValue(mRef, (snapshot) => {
      callback(snapshot.val() || null);
    });
  }

  const emit = () => {
    const all = readLocalDb();
    callback(all[tournamentId]?.matches?.[matchId] || null);
  };
  emit();
  localListeners.add(emit);
  const onStorage = (e) => {
    if (e.key === LOCAL_DB_KEY) emit();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    localListeners.delete(emit);
    window.removeEventListener('storage', onStorage);
  };
}

// ============================================================================
// Mutations
// ============================================================================

async function readTournamentOnce(tournamentId) {
  const db = getDatabaseInstance();
  if (db) {
    const snap = await get(ref(db, `tournaments/${tournamentId}`));
    return snap.val() || null;
  }
  const all = readLocalDb();
  return all[tournamentId] || null;
}

async function writeTournament(tournamentId, data) {
  const db = getDatabaseInstance();
  if (db) {
    await set(ref(db, `tournaments/${tournamentId}`), data);
    return;
  }
  const all = readLocalDb();
  all[tournamentId] = data;
  writeLocalDb(all);
}

export async function createTournament({
  name,
  format = 'bracket',
  maxPlayers = 8,
  turnTimeLimit = 10,
  host,
}) {
  const id = `TRN-${randomCode(4)}`;
  const now = Date.now();
  const tournament = {
    id,
    name: name.trim() || `Open Turnamen ${id}`,
    format, // 'bracket' | 'arena'
    maxPlayers: Math.min(20, Math.max(2, Number(maxPlayers) || 8)),
    turnTimeLimit,
    status: format === 'arena' ? 'active' : 'open',
    hostId: host.id,
    hostName: host.name,
    createdAt: now,
    winner: null,
    players: {
      [host.id]: {
        id: host.id,
        name: host.name,
        joinedAt: now,
        points: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        eliminated: false,
      },
    },
    matches: {},
  };

  await writeTournament(id, tournament);
  return tournament;
}

export async function joinTournament(rawId, player) {
  const id = normalizeTournamentId(rawId);
  if (!id) throw new Error('Kode turnamen tidak valid.');

  const tournament = await readTournamentOnce(id);
  if (!tournament) {
    throw new Error(`Turnamen "${id}" tidak ditemukan di database.`);
  }

  const players = tournament.players || {};
  if (players[player.id]) {
    // Update nickname if changed
    players[player.id].name = player.name;
    tournament.players = players;
    await writeTournament(id, tournament);
    return tournament;
  }

  if (tournament.status === 'finished') {
    throw new Error('Turnamen ini sudah berakhir.');
  }

  if (tournament.format === 'bracket' && tournament.status !== 'open') {
    throw new Error('Pendaftaran turnamen Bracket ini sudah ditutup karena sedang berlangsung.');
  }

  const currentCount = Object.keys(players).length;
  if (currentCount >= (tournament.maxPlayers || 8)) {
    throw new Error('Kuota peserta turnamen sudah penuh.');
  }

  const newPlayer = {
    id: player.id,
    name: player.name,
    joinedAt: Date.now(),
    points: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    eliminated: false,
  };

  const db = getDatabaseInstance();
  if (db) {
    await set(ref(db, `tournaments/${id}/players/${player.id}`), newPlayer);
  } else {
    tournament.players = { ...players, [player.id]: newPlayer };
    await writeTournament(id, tournament);
  }

  return await readTournamentOnce(id);
}

/**
 * Generate full single-elimination bracket tree (supports 2 up to 20+ players)
 * with fair, standard BYE distribution (no empty double-BYE matches).
 */
export async function startBracketTournament(tournamentId) {
  const tournament = await readTournamentOnce(tournamentId);
  if (!tournament) throw new Error('Turnamen tidak ditemukan.');
  if (tournament.format !== 'bracket') return tournament;

  const playerList = Object.values(tournament.players || {});
  if (playerList.length < 2) {
    throw new Error('Minimal dibutuhkan 2 peserta untuk memulai turnamen Bracket.');
  }

  // Shuffle players fairly
  const shuffled = [...playerList].sort(() => Math.random() - 0.5);
  const totalRounds = Math.max(1, Math.ceil(Math.log2(shuffled.length)));
  const bracketSize = Math.pow(2, totalRounds); // 2, 4, 8, 16, or 32
  const matches = {};

  // Build empty tree for all rounds
  for (let round = 1; round <= totalRounds; round++) {
    const matchCount = bracketSize / Math.pow(2, round);
    for (let slot = 0; slot < matchCount; slot++) {
      const id = `m-r${round}-${slot}`;
      const nextRound = round + 1;
      const nextMatchId =
        round < totalRounds ? `m-r${nextRound}-${Math.floor(slot / 2)}` : null;
      const nextSlot = slot % 2 === 0 ? 'white' : 'black';

      matches[id] = {
        id,
        round,
        slot,
        nextMatchId,
        nextSlot,
        whiteId: null,
        whiteName: null,
        blackId: null,
        blackName: null,
        fen: INITIAL_FEN,
        pgn: '',
        lastMove: null,
        turn: 'w',
        status: 'pending',
        winner: null,
        winnerId: null,
        endReason: null,
        updatedAt: Date.now(),
      };
    }
  }

  // Standard BYE distribution:
  // Put first round1Count players in white slots 0..round1Count-1,
  // then remaining players in black slots 0..(N - round1Count - 1).
  // Every Round-1 match has at least 1 player; single-player matches auto-advance via BYE.
  const round1Count = bracketSize / 2;
  for (let slot = 0; slot < round1Count; slot++) {
    const m = matches[`m-r1-${slot}`];
    const p1 = shuffled[slot] || null;
    const p2 = shuffled[round1Count + slot] || null;

    if (p1) {
      m.whiteId = p1.id;
      m.whiteName = p1.name;
    }
    if (p2) {
      m.blackId = p2.id;
      m.blackName = p2.name;
    }

    if (p1 && p2) {
      m.status = 'playing';
    } else if (p1 && !p2) {
      m.status = 'finished';
      m.winner = 'w';
      m.winnerId = p1.id;
      m.endReason = 'bye';
      if (m.nextMatchId && matches[m.nextMatchId]) {
        const next = matches[m.nextMatchId];
        if (m.nextSlot === 'white') {
          next.whiteId = p1.id;
          next.whiteName = p1.name;
        } else {
          next.blackId = p1.id;
          next.blackName = p1.name;
        }
      }
    }
  }

  // Activate any Round 2+ matches that already have both players from BYEs
  for (const m of Object.values(matches)) {
    if (m.status === 'pending' && m.whiteId && m.blackId) {
      m.status = 'playing';
    }
  }

  tournament.status = 'active';
  tournament.bracketSize = bracketSize;
  tournament.totalRounds = totalRounds;
  tournament.matches = matches;

  await writeTournament(tournamentId, tournament);
  return tournament;
}

/**
 * For Arena mode: join an existing waiting table or open a new waiting table.
 */
export async function createOrJoinArenaMatch(tournamentId, player) {
  const tournament = await readTournamentOnce(tournamentId);
  if (!tournament) throw new Error('Turnamen tidak ditemukan.');
  if (tournament.status === 'finished') {
    throw new Error('Turnamen Arena ini sudah berakhir.');
  }

  const matches = tournament.matches || {};

  // Check if player already has an active or waiting match
  const existingMine = Object.values(matches).find(
    (m) =>
      (m.status === 'playing' || m.status === 'waiting') &&
      (m.whiteId === player.id || m.blackId === player.id)
  );
  if (existingMine) return existingMine;

  // Look for another player's waiting table
  const waitingMatch = Object.values(matches).find(
    (m) => m.status === 'waiting' && m.whiteId && !m.blackId && m.whiteId !== player.id
  );

  if (waitingMatch) {
    const updatedMatch = {
      ...waitingMatch,
      blackId: player.id,
      blackName: player.name,
      status: 'playing',
      updatedAt: Date.now(),
    };
    const db = getDatabaseInstance();
    if (db) {
      await set(
        ref(db, `tournaments/${tournamentId}/matches/${waitingMatch.id}`),
        updatedMatch
      );
    } else {
      tournament.matches = { ...matches, [waitingMatch.id]: updatedMatch };
      await writeTournament(tournamentId, tournament);
    }
    return updatedMatch;
  }

  // Otherwise create a new waiting table as White
  const matchId = `arena-${Date.now().toString(36)}-${randomCode(3).toLowerCase()}`;
  const newMatch = {
    id: matchId,
    round: 1,
    slot: Object.keys(matches).length,
    whiteId: player.id,
    whiteName: player.name,
    blackId: null,
    blackName: null,
    fen: INITIAL_FEN,
    pgn: '',
    lastMove: null,
    turn: 'w',
    status: 'waiting',
    winner: null,
    winnerId: null,
    endReason: null,
    updatedAt: Date.now(),
  };

  const db = getDatabaseInstance();
  if (db) {
    await set(ref(db, `tournaments/${tournamentId}/matches/${matchId}`), newMatch);
  } else {
    tournament.matches = { ...matches, [matchId]: newMatch };
    await writeTournament(tournamentId, tournament);
  }
  return newMatch;
}

export async function submitTournamentMove(tournamentId, matchId, payload) {
  const updateData = {
    fen: payload.fen,
    pgn: payload.pgn,
    lastMove: payload.lastMove || null,
    turn: payload.turn,
    updatedAt: Date.now(),
  };

  const db = getDatabaseInstance();
  if (db) {
    await update(
      ref(db, `tournaments/${tournamentId}/matches/${matchId}`),
      updateData
    );
    return;
  }

  const all = readLocalDb();
  if (all[tournamentId]?.matches?.[matchId]) {
    all[tournamentId].matches[matchId] = {
      ...all[tournamentId].matches[matchId],
      ...updateData,
    };
    writeLocalDb(all);
  }
}

export async function finishTournamentMatch(
  tournamentId,
  matchId,
  { winner, endReason }
) {
  const tournament = await readTournamentOnce(tournamentId);
  if (!tournament || !tournament.matches?.[matchId]) return null;

  const match = tournament.matches[matchId];
  if (match.status === 'finished') return tournament;

  const winnerId =
    winner === 'w' ? match.whiteId : winner === 'b' ? match.blackId : null;
  const winnerName =
    winner === 'w' ? match.whiteName : winner === 'b' ? match.blackName : null;
  const loserId =
    winner === 'w' ? match.blackId : winner === 'b' ? match.whiteId : null;

  match.status = 'finished';
  match.winner = winner;
  match.winnerId = winnerId;
  match.endReason = endReason || 'checkmate';
  match.updatedAt = Date.now();

  const players = tournament.players || {};

  // Update player stats (+2 win, +1 draw, 0 loss)
  if (winner === 'draw') {
    if (match.whiteId && players[match.whiteId]) {
      players[match.whiteId].draws = (players[match.whiteId].draws || 0) + 1;
      players[match.whiteId].points = (players[match.whiteId].points || 0) + 1;
    }
    if (match.blackId && players[match.blackId]) {
      players[match.blackId].draws = (players[match.blackId].draws || 0) + 1;
      players[match.blackId].points = (players[match.blackId].points || 0) + 1;
    }
  } else {
    if (winnerId && players[winnerId]) {
      players[winnerId].wins = (players[winnerId].wins || 0) + 1;
      players[winnerId].points = (players[winnerId].points || 0) + 2;
    }
    if (loserId && players[loserId]) {
      players[loserId].losses = (players[loserId].losses || 0) + 1;
      if (tournament.format === 'bracket') {
        players[loserId].eliminated = true;
      }
    }
  }

  // Bracket progression
  if (tournament.format === 'bracket') {
    // On draw in bracket, white advances or rematch could be done; default to white if draw
    const advancingId = winnerId || match.whiteId;
    const advancingName = winnerName || match.whiteName;

    if (match.nextMatchId && tournament.matches[match.nextMatchId]) {
      const next = tournament.matches[match.nextMatchId];
      if (match.nextSlot === 'white') {
        next.whiteId = advancingId;
        next.whiteName = advancingName;
      } else {
        next.blackId = advancingId;
        next.blackName = advancingName;
      }
      if (next.whiteId && next.blackId && next.status === 'pending') {
        next.status = 'playing';
      }
    } else {
      // Final match completed — crown champion!
      tournament.status = 'finished';
      tournament.winner = {
        id: advancingId,
        name: advancingName,
      };
    }
  }

  tournament.players = players;
  await writeTournament(tournamentId, tournament);
  return tournament;
}

export async function finishArenaTournament(tournamentId) {
  const tournament = await readTournamentOnce(tournamentId);
  if (!tournament) return null;

  const sorted = Object.values(tournament.players || {}).sort(
    (a, b) => (b.points || 0) - (a.points || 0) || (b.wins || 0) - (a.wins || 0)
  );
  const top = sorted[0] || null;

  tournament.status = 'finished';
  tournament.winner = top ? { id: top.id, name: top.name } : null;
  await writeTournament(tournamentId, tournament);
  return tournament;
}
