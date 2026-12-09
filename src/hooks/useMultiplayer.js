import { useCallback, useEffect, useRef, useState } from 'react';
import Peer from 'peerjs';

const PEER_PREFIX = 'grandmaster-dark-chess-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return `GM-${code}`;
}

export function normalizeRoomCode(raw) {
  if (!raw) return '';
  let text = raw.trim();
  // Support pasting a full invite URL containing ?room=...
  try {
    if (text.includes('room=')) {
      const url = new URL(text);
      const param = url.searchParams.get('room');
      if (param) text = param;
    }
  } catch {
    const match = text.match(/room=([A-Za-z0-9-]+)/i);
    if (match) text = match[1];
  }
  text = text.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (text && !text.startsWith('GM-') && text.length === 5) {
    text = `GM-${text}`;
  }
  return text;
}

function toPeerId(roomCode) {
  return `${PEER_PREFIX}${roomCode.toLowerCase()}`;
}

export function buildInviteUrl(roomCode) {
  if (typeof window === 'undefined' || !roomCode) return '';
  const url = new URL(window.location.href);
  url.searchParams.set('room', roomCode);
  return url.toString();
}

/**
 * Custom hook wrapping PeerJS WebRTC DataConnection for real-time 2-player chess.
 */
export function useMultiplayer({ onMessage, onConnected }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'creating' | 'waiting' | 'joining' | 'connected' | 'disconnected' | 'error'
  const [role, setRole] = useState(null); // 'host' | 'guest' | null
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState(null);

  const peerRef = useRef(null);
  const connRef = useRef(null);
  const timeoutRef = useRef(null);
  const onMessageRef = useRef(onMessage);
  const onConnectedRef = useRef(onConnected);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    onConnectedRef.current = onConnected;
  }, [onConnected]);

  const cleanup = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (connRef.current) {
      try {
        connRef.current.close();
      } catch {
        // ignore
      }
      connRef.current = null;
    }
    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // ignore
      }
      peerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  const sendMessage = useCallback((payload) => {
    const conn = connRef.current;
    if (conn && conn.open) {
      conn.send(payload);
      return true;
    }
    return false;
  }, []);

  const attachConnectionHandlers = useCallback((conn, currentRole) => {
    connRef.current = conn;

    conn.on('open', () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      setStatus('connected');
      setError(null);
      if (onConnectedRef.current) {
        onConnectedRef.current(currentRole);
      }
    });

    conn.on('data', (data) => {
      if (onMessageRef.current && data && typeof data === 'object') {
        onMessageRef.current(data);
      }
    });

    conn.on('close', () => {
      if (connRef.current === conn) {
        connRef.current = null;
        setStatus('disconnected');
      }
    });

    conn.on('error', (err) => {
      console.error('PeerJS connection error:', err);
      setError('Koneksi dengan lawan terputus.');
      setStatus('disconnected');
    });
  }, []);

  const createRoom = useCallback(
    (customCode) => {
      cleanup();
      const code = customCode || generateRoomCode();
      setRoomCode(code);
      setRole('host');
      setError(null);
      setStatus('creating');

      const peer = new Peer(toPeerId(code), {
        debug: 1,
      });
      peerRef.current = peer;

      peer.on('open', () => {
        setStatus('waiting');
      });

      peer.on('connection', (conn) => {
        // Only allow one opponent at a time
        if (connRef.current && connRef.current.open) {
          conn.close();
          return;
        }
        attachConnectionHandlers(conn, 'host');
      });

      peer.on('error', (err) => {
        console.error('PeerJS host error:', err);
        if (err.type === 'unavailable-id') {
          // Retry with a fresh random code
          createRoom(generateRoomCode());
          return;
        }
        setError(
          err.type === 'network' || err.type === 'server-error'
            ? 'Gagal terhubung ke server PeerJS. Periksa koneksi internet Anda.'
            : `Gagal membuat room (${err.type || 'error'}).`
        );
        setStatus('error');
      });

      return code;
    },
    [cleanup, attachConnectionHandlers]
  );

  const joinRoom = useCallback(
    (rawCode) => {
      const code = normalizeRoomCode(rawCode);
      if (!code) {
        setError('Masukkan kode Room yang valid (contoh: GM-4K9X2).');
        setStatus('error');
        return false;
      }

      cleanup();
      setRoomCode(code);
      setRole('guest');
      setError(null);
      setStatus('joining');

      const peer = new Peer({
        debug: 1,
      });
      peerRef.current = peer;

      timeoutRef.current = setTimeout(() => {
        if (!connRef.current || !connRef.current.open) {
          setError(
            'Waktu habis saat menghubungi Room. Pastikan kode benar dan host masih menunggu.'
          );
          setStatus('error');
          cleanup();
        }
      }, 14000);

      peer.on('open', () => {
        const conn = peer.connect(toPeerId(code), {
          reliable: true,
        });
        attachConnectionHandlers(conn, 'guest');
      });

      peer.on('error', (err) => {
        console.error('PeerJS guest error:', err);
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        if (err.type === 'peer-unavailable') {
          setError(`Room "${code}" tidak ditemukan atau sudah ditutup.`);
        } else {
          setError(`Gagal bergabung ke room (${err.type || 'koneksi gagal'}).`);
        }
        setStatus('error');
      });

      return true;
    },
    [cleanup, attachConnectionHandlers]
  );

  const leaveRoom = useCallback(() => {
    cleanup();
    setStatus('idle');
    setRole(null);
    setRoomCode('');
    setError(null);
  }, [cleanup]);

  return {
    status,
    role,
    roomCode,
    error,
    createRoom,
    joinRoom,
    leaveRoom,
    sendMessage,
  };
}
