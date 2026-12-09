import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Crown, Github, Home, Wifi } from 'lucide-react';
import ChessBoardArea from './components/ChessBoardArea';
import Sidebar from './components/Sidebar';
import GameOverModal from './components/GameOverModal';
import Lobby from './components/Lobby';
import { getBestMove } from './engine/chessAI';
import { normalizeRoomCode, useMultiplayer } from './hooks/useMultiplayer';
import {
  findKingSquare,
  getCapturedPieces,
  getGameStatus,
} from './utils/chessHelpers';

function getInitialRoomFromUrl() {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return normalizeRoomCode(params.get('room') || '');
}

export default function App() {
  const gameRef = useRef(new Chess());
  const [gameVersion, setGameVersion] = useState(0);

  const [view, setView] = useState('lobby'); // 'lobby' | 'game'
  const [initialRoomCode] = useState(() => getInitialRoomFromUrl());

  const [gameMode, setGameMode] = useState('local'); // 'local' | 'ai' | 'online'
  const [aiDifficulty, setAiDifficulty] = useState('medium'); // 'easy' | 'medium' | 'hard'
  const [playerColor, setPlayerColor] = useState('w'); // 'w' | 'b'
  const [boardOrientation, setBoardOrientation] = useState('white'); // 'white' | 'black'

  const [turnTimeLimit, setTurnTimeLimit] = useState(0); // 0 (off) | 5 | 10 | 15 seconds
  const [timeLeft, setTimeLeft] = useState(0);
  const [timedOutColor, setTimedOutColor] = useState(null); // 'w' | 'b' | null

  const [selectedSquare, setSelectedSquare] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');

  const hostColorRef = useRef('w');
  const turnTimeLimitRef = useRef(0);
  const lastMoveRef = useRef(null);
  const noticeTimerRef = useRef(null);
  const sendMessageRef = useRef(() => false);

  const showNotice = useCallback((text) => {
    setSyncNotice(text);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setSyncNotice(''), 3000);
  }, []);

  const syncGame = useCallback(() => {
    setGameVersion((v) => v + 1);
    setSelectedSquare(null);
    setValidMoves([]);
  }, []);

  const resetLocalBoard = useCallback(
    (overrideTimeLimit) => {
      const limit =
        typeof overrideTimeLimit === 'number'
          ? overrideTimeLimit
          : turnTimeLimitRef.current;
      gameRef.current = new Chess();
      lastMoveRef.current = null;
      setLastMove(null);
      setPendingPromotion(null);
      setIsAiThinking(false);
      setTimedOutColor(null);
      setShowGameOverModal(false);
      setTimeLeft(limit);
      syncGame();
    },
    [syncGame]
  );

  // Handle incoming real-time PeerJS messages
  const handleRemoteMessage = useCallback(
    (msg) => {
      if (!msg?.type) return;

      if (msg.type === 'sync') {
        const chess = new Chess();
        if (msg.pgn) {
          try {
            chess.loadPgn(msg.pgn);
          } catch {
            if (msg.fen) chess.load(msg.fen);
          }
        } else if (msg.fen) {
          chess.load(msg.fen);
        }
        gameRef.current = chess;
        const guestColor = msg.hostColor === 'w' ? 'b' : 'w';
        const syncedLimit = typeof msg.turnTimeLimit === 'number' ? msg.turnTimeLimit : 0;
        hostColorRef.current = msg.hostColor || 'w';
        turnTimeLimitRef.current = syncedLimit;
        setTurnTimeLimit(syncedLimit);
        setTimeLeft(syncedLimit);
        setTimedOutColor(null);
        setPlayerColor(guestColor);
        setBoardOrientation(guestColor === 'w' ? 'white' : 'black');
        lastMoveRef.current = msg.lastMove || null;
        setLastMove(msg.lastMove || null);
        setPendingPromotion(null);
        setGameMode('online');
        setView('game');
        syncGame();
        showNotice(
          syncedLimit > 0
            ? `Terhubung! Waktu ${syncedLimit} detik/langkah.`
            : 'Terhubung ke Room! Permainan dimulai.'
        );
        return;
      }

      if (msg.type === 'hello') {
        sendMessageRef.current({
          type: 'sync',
          fen: gameRef.current.fen(),
          pgn: gameRef.current.pgn(),
          hostColor: hostColorRef.current,
          turnTimeLimit: turnTimeLimitRef.current,
          lastMove: lastMoveRef.current,
        });
        return;
      }

      if (msg.type === 'move') {
        try {
          const move = gameRef.current.move({
            from: msg.from,
            to: msg.to,
            promotion: msg.promotion || 'q',
          });
          if (move) {
            const lm = { from: move.from, to: move.to };
            lastMoveRef.current = lm;
            setLastMove(lm);
            setPendingPromotion(null);
            setTimeLeft(turnTimeLimitRef.current);
            syncGame();
          }
        } catch {
          if (msg.fen) {
            try {
              gameRef.current.load(msg.fen);
              setTimeLeft(turnTimeLimitRef.current);
              syncGame();
            } catch {
              // ignore
            }
          }
        }
        return;
      }

      if (msg.type === 'timeout') {
        if (msg.loserColor === 'w' || msg.loserColor === 'b') {
          setTimedOutColor(msg.loserColor);
          setTimeLeft(0);
        }
        return;
      }

      if (msg.type === 'reset') {
        resetLocalBoard(turnTimeLimitRef.current);
        showNotice('Babak baru dimulai!');
      }
    },
    [resetLocalBoard, syncGame, showNotice]
  );

  const handlePeerConnected = useCallback(
    (connectedRole) => {
      if (connectedRole === 'host') {
        const myColor = hostColorRef.current;
        const limit = turnTimeLimitRef.current;
        setPlayerColor(myColor);
        setBoardOrientation(myColor === 'w' ? 'white' : 'black');
        setTimeLeft(limit);
        setTimedOutColor(null);
        setGameMode('online');
        setView('game');
        showNotice(
          limit > 0
            ? `Lawan bergabung! Waktu ${limit} detik/langkah.`
            : 'Lawan bergabung! Permainan dimulai.'
        );
        sendMessageRef.current({
          type: 'sync',
          fen: gameRef.current.fen(),
          pgn: gameRef.current.pgn(),
          hostColor: myColor,
          turnTimeLimit: limit,
          lastMove: lastMoveRef.current,
        });
      } else {
        sendMessageRef.current({ type: 'hello' });
      }
    },
    [showNotice]
  );

  const multiplayer = useMultiplayer({
    onMessage: handleRemoteMessage,
    onConnected: handlePeerConnected,
  });

  useEffect(() => {
    sendMessageRef.current = multiplayer.sendMessage;
  }, [multiplayer.sendMessage]);

  const game = gameRef.current;
  const fen = game.fen();
  const turn = game.turn();
  const isBoardGameOver = game.isGameOver();
  const isGameOver = isBoardGameOver || Boolean(timedOutColor);

  const status = useMemo(() => {
    if (timedOutColor) {
      const winner = timedOutColor === 'w' ? 'Hitam' : 'Putih';
      const loser = timedOutColor === 'w' ? 'Putih' : 'Hitam';
      return {
        isOver: true,
        title: 'Waktu Habis!',
        subtitle: `${winner} menang (${loser} kehabisan waktu)`,
        winner: timedOutColor === 'w' ? 'b' : 'w',
        badge: 'Timeout',
        tone: 'emerald',
      };
    }
    return getGameStatus(game);
  }, [gameVersion, timedOutColor]);

  const history = useMemo(() => game.history({ verbose: true }), [gameVersion]);
  const captured = useMemo(() => getCapturedPieces(game), [gameVersion]);
  const pgn = useMemo(() => game.pgn(), [gameVersion]);

  const isPlayerTurn =
    gameMode === 'local'
      ? true
      : gameMode === 'ai'
        ? turn === playerColor
        : multiplayer.status === 'connected' && turn === playerColor;

  // Per-turn countdown timer (5s / 10s / 15s)
  useEffect(() => {
    if (view !== 'game') return;
    if (turnTimeLimit <= 0) return;
    if (isGameOver) return;
    if (gameMode === 'online' && multiplayer.status !== 'connected') return;

    const turnStartedAt = Date.now();
    setTimeLeft(turnTimeLimit);

    const interval = setInterval(() => {
      const elapsedSec = (Date.now() - turnStartedAt) / 1000;
      const remaining = Math.max(0, turnTimeLimit - elapsedSec);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        const loser = gameRef.current.turn();
        setTimedOutColor(loser);
        if (gameMode === 'online' && loser === playerColor) {
          sendMessageRef.current({ type: 'timeout', loserColor: loser });
        }
      }
    }, 100);

    return () => clearInterval(interval);
  }, [
    view,
    turnTimeLimit,
    gameVersion,
    isGameOver,
    gameMode,
    multiplayer.status,
    playerColor,
  ]);

  // Show game over modal automatically when game ends
  useEffect(() => {
    if (view === 'game' && status.isOver) {
      setShowGameOverModal(true);
    } else {
      setShowGameOverModal(false);
    }
  }, [status.isOver, view]);

  // Execute a local move and broadcast if in Online mode
  const executeMove = useCallback(
    (from, to, promotion = 'q', broadcast = true) => {
      try {
        const move = gameRef.current.move({ from, to, promotion });
        if (!move) return false;
        const lm = { from: move.from, to: move.to };
        lastMoveRef.current = lm;
        setLastMove(lm);
        setPendingPromotion(null);
        setTimeLeft(turnTimeLimitRef.current);
        syncGame();

        if (broadcast && gameMode === 'online') {
          multiplayer.sendMessage({
            type: 'move',
            from: move.from,
            to: move.to,
            promotion: move.promotion || promotion,
            san: move.san,
            fen: gameRef.current.fen(),
          });
        }
        return true;
      } catch {
        return false;
      }
    },
    [syncGame, gameMode, multiplayer]
  );

  // Trigger AI move when it's computer's turn
  useEffect(() => {
    if (view !== 'game' || gameMode !== 'ai') return;
    if (isGameOver) return;
    if (gameRef.current.turn() === playerColor) return;

    setIsAiThinking(true);
    const currentFen = gameRef.current.fen();

    const timer = setTimeout(() => {
      const bestMove = getBestMove(currentFen, aiDifficulty);
      if (bestMove && gameRef.current.fen() === currentFen) {
        executeMove(bestMove.from, bestMove.to, bestMove.promotion || 'q', false);
      }
      setIsAiThinking(false);
    }, 320);

    return () => {
      clearTimeout(timer);
      setIsAiThinking(false);
    };
  }, [view, gameVersion, gameMode, playerColor, aiDifficulty, isGameOver, executeMove]);

  const isPromotionMove = useCallback((from, to) => {
    const moves = gameRef.current.moves({ square: from, verbose: true });
    return moves.some((m) => m.to === to && Boolean(m.promotion));
  }, []);

  const handleSquareClick = useCallback(
    ({ square }) => {
      if (isGameOver || isAiThinking || !isPlayerTurn || pendingPromotion) return;

      if (selectedSquare && validMoves.some((m) => m.to === square)) {
        if (isPromotionMove(selectedSquare, square)) {
          setPendingPromotion({
            from: selectedSquare,
            to: square,
            color: gameRef.current.turn(),
          });
          return;
        }
        executeMove(selectedSquare, square);
        return;
      }

      if (selectedSquare === square) {
        setSelectedSquare(null);
        setValidMoves([]);
        return;
      }

      const piece = gameRef.current.get(square);
      if (piece && piece.color === gameRef.current.turn()) {
        const moves = gameRef.current.moves({ square, verbose: true });
        setSelectedSquare(square);
        setValidMoves(moves);
      } else {
        setSelectedSquare(null);
        setValidMoves([]);
      }
    },
    [
      isGameOver,
      isAiThinking,
      isPlayerTurn,
      pendingPromotion,
      selectedSquare,
      validMoves,
      isPromotionMove,
      executeMove,
    ]
  );

  const handlePieceDrop = useCallback(
    ({ sourceSquare, targetSquare }) => {
      if (!targetSquare || isGameOver || isAiThinking || !isPlayerTurn) {
        return false;
      }
      if (sourceSquare === targetSquare) return false;

      if (isPromotionMove(sourceSquare, targetSquare)) {
        setPendingPromotion({
          from: sourceSquare,
          to: targetSquare,
          color: gameRef.current.turn(),
        });
        return false;
      }

      return executeMove(sourceSquare, targetSquare);
    },
    [isGameOver, isAiThinking, isPlayerTurn, isPromotionMove, executeMove]
  );

  const handleCanDragPiece = useCallback(
    ({ piece }) => {
      if (isGameOver || isAiThinking || !isPlayerTurn) return false;
      const pieceColor = piece?.pieceType?.[0];
      return pieceColor === gameRef.current.turn();
    },
    [isGameOver, isAiThinking, isPlayerTurn]
  );

  const handleSelectPromotion = (promotionPiece) => {
    if (!pendingPromotion) return;
    executeMove(pendingPromotion.from, pendingPromotion.to, promotionPiece);
  };

  const handleNewGame = useCallback(() => {
    resetLocalBoard();
    if (gameMode === 'online' && multiplayer.status === 'connected') {
      multiplayer.sendMessage({
        type: 'reset',
        hostColor: hostColorRef.current,
      });
      showNotice('Babak baru dimulai!');
    }
  }, [resetLocalBoard, gameMode, multiplayer, showNotice]);

  const handleUndo = useCallback(() => {
    if (isAiThinking || gameMode === 'online') return;
    const hist = gameRef.current.history();
    if (hist.length === 0) return;

    if (gameMode === 'ai') {
      gameRef.current.undo();
      if (
        gameRef.current.turn() !== playerColor &&
        gameRef.current.history().length > 0
      ) {
        gameRef.current.undo();
      }
    } else {
      gameRef.current.undo();
    }

    const updatedHistory = gameRef.current.history({ verbose: true });
    const prev = updatedHistory[updatedHistory.length - 1];
    const lm = prev ? { from: prev.from, to: prev.to } : null;
    lastMoveRef.current = lm;
    setLastMove(lm);
    setPendingPromotion(null);
    setTimedOutColor(null);
    setTimeLeft(turnTimeLimitRef.current);
    syncGame();
  }, [gameMode, playerColor, isAiThinking, syncGame]);

  const handleFlipBoard = useCallback(() => {
    setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'));
  }, []);

  const handleModeChange = useCallback(
    (mode) => {
      if (mode === gameMode) return;
      setGameMode(mode);
      resetLocalBoard();
      setBoardOrientation(mode === 'ai' && playerColor === 'b' ? 'black' : 'white');
    },
    [gameMode, playerColor, resetLocalBoard]
  );

  const handlePlayerColorChange = useCallback(
    (color) => {
      if (color === playerColor) return;
      setPlayerColor(color);
      setBoardOrientation(color === 'w' ? 'white' : 'black');
      if (view === 'game') {
        resetLocalBoard();
      }
    },
    [playerColor, view, resetLocalBoard]
  );

  // Lobby entry handlers
  const handleStartLocal = useCallback(
    (timeLimit = 0) => {
      multiplayer.leaveRoom();
      turnTimeLimitRef.current = timeLimit;
      setTurnTimeLimit(timeLimit);
      setGameMode('local');
      setBoardOrientation('white');
      resetLocalBoard(timeLimit);
      setView('game');
    },
    [multiplayer, resetLocalBoard]
  );

  const handleStartAi = useCallback(
    (timeLimit = 0) => {
      multiplayer.leaveRoom();
      turnTimeLimitRef.current = timeLimit;
      setTurnTimeLimit(timeLimit);
      setGameMode('ai');
      setBoardOrientation(playerColor === 'w' ? 'white' : 'black');
      resetLocalBoard(timeLimit);
      setView('game');
    },
    [multiplayer, playerColor, resetLocalBoard]
  );

  const handleCreateOnlineRoom = useCallback(
    (chosenHostColor, timeLimit = 10) => {
      hostColorRef.current = chosenHostColor;
      turnTimeLimitRef.current = timeLimit;
      setTurnTimeLimit(timeLimit);
      setPlayerColor(chosenHostColor);
      setBoardOrientation(chosenHostColor === 'w' ? 'white' : 'black');
      resetLocalBoard(timeLimit);
      multiplayer.createRoom();
    },
    [multiplayer, resetLocalBoard]
  );

  const handleJoinOnlineRoom = useCallback(
    (code) => {
      resetLocalBoard(0);
      multiplayer.joinRoom(code);
    },
    [multiplayer, resetLocalBoard]
  );

  const handleBackToLobby = useCallback(() => {
    multiplayer.leaveRoom();
    setSyncNotice('');
    setTimedOutColor(null);
    setView('lobby');
    if (typeof window !== 'undefined' && window.location.search.includes('room=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('room');
      window.history.replaceState({}, '', url.toString());
    }
  }, [multiplayer]);

  const squareStyles = useMemo(() => {
    const styles = {};

    if (lastMove) {
      styles[lastMove.from] = {
        backgroundColor: 'rgba(245, 197, 66, 0.28)',
      };
      styles[lastMove.to] = {
        backgroundColor: 'rgba(245, 197, 66, 0.36)',
      };
    }

    if (selectedSquare) {
      styles[selectedSquare] = {
        ...styles[selectedSquare],
        backgroundColor: 'rgba(16, 185, 129, 0.42)',
      };
    }

    for (const move of validMoves) {
      const hasPiece = Boolean(gameRef.current.get(move.to));
      styles[move.to] = {
        ...styles[move.to],
        background: hasPiece
          ? 'radial-gradient(circle, transparent 58%, rgba(16, 185, 129, 0.72) 60%, rgba(16, 185, 129, 0.72) 74%, transparent 76%)'
          : 'radial-gradient(circle, rgba(16, 185, 129, 0.62) 20%, transparent 23%)',
        cursor: 'pointer',
      };
    }

    if (gameRef.current.inCheck()) {
      const kingSq = findKingSquare(gameRef.current, gameRef.current.turn());
      if (kingSq) {
        styles[kingSq] = {
          ...styles[kingSq],
          background:
            'radial-gradient(circle, rgba(239, 68, 68, 0.9) 0%, rgba(220, 38, 38, 0.55) 60%, rgba(185, 28, 28, 0.15) 85%)',
        };
      }
    }

    return styles;
  }, [lastMove, selectedSquare, validMoves, gameVersion]);

  const modeBadgeLabel =
    gameMode === 'online'
      ? `Online • ${multiplayer.roomCode}`
      : gameMode === 'ai'
        ? 'Mode: Lawan AI'
        : 'Mode: 1 Perangkat';

  return (
    <div className="min-h-screen flex flex-col bg-[#0e1014] text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-[#11141b]/90 backdrop-blur-md sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={view === 'game' ? handleBackToLobby : undefined}
            className={`flex items-center gap-2.5 text-left ${
              view === 'game' ? 'cursor-pointer group' : 'cursor-default'
            }`}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30 group-hover:bg-emerald-500/25 transition-colors">
              <Crown className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-100 leading-none">
                Grandmaster Dark
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block mt-0.5">
                Papan Catur Online • AI, Lokal &amp; WebRTC Multiplayer
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            {view === 'game' && (
              <>
                <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#151922] px-3 py-1 text-[11px] text-slate-300">
                  {gameMode === 'online' ? (
                    <Wifi className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  )}
                  {modeBadgeLabel}
                </span>
                <button
                  type="button"
                  onClick={handleBackToLobby}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#151922] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-emerald-500/50 hover:text-white transition-colors cursor-pointer"
                >
                  <Home className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Lobi</span>
                </button>
              </>
            )}
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#151922] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
              title="Siap di-deploy ke GitHub Pages"
            >
              <Github className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">GitHub Pages</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content: Lobby or Chess Game */}
      {view === 'lobby' ? (
        <Lobby
          initialJoinCode={initialRoomCode}
          aiDifficulty={aiDifficulty}
          onDifficultyChange={setAiDifficulty}
          playerColor={playerColor}
          onPlayerColorChange={handlePlayerColorChange}
          onStartLocal={handleStartLocal}
          onStartAi={handleStartAi}
          multiplayer={multiplayer}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
          onCancelOnline={multiplayer.leaveRoom}
        />
      ) : (
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-5 sm:py-7 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6 lg:gap-8">
          <section className="w-full flex-1 flex justify-center">
            <ChessBoardArea
              fen={fen}
              boardOrientation={boardOrientation}
              squareStyles={squareStyles}
              onSquareClick={handleSquareClick}
              onPieceDrop={handlePieceDrop}
              canDragPiece={handleCanDragPiece}
              pendingPromotion={pendingPromotion}
              onSelectPromotion={handleSelectPromotion}
              onCancelPromotion={() => setPendingPromotion(null)}
              turn={turn}
              isGameOver={isGameOver}
              gameMode={gameMode}
              playerColor={playerColor}
              aiDifficulty={aiDifficulty}
              captured={captured}
              turnTimeLimit={turnTimeLimit}
              timeLeft={timeLeft}
            />
          </section>

          <Sidebar
            turn={turn}
            status={status}
            gameMode={gameMode}
            onModeChange={handleModeChange}
            aiDifficulty={aiDifficulty}
            onDifficultyChange={setAiDifficulty}
            playerColor={playerColor}
            onPlayerColorChange={handlePlayerColorChange}
            isAiThinking={isAiThinking}
            multiplayer={multiplayer}
            syncNotice={syncNotice}
            turnTimeLimit={turnTimeLimit}
            captured={captured}
            history={history}
            fen={fen}
            pgn={pgn}
            canUndo={history.length > 0}
            onNewGame={handleNewGame}
            onUndo={handleUndo}
            onFlipBoard={handleFlipBoard}
            onBackToLobby={handleBackToLobby}
          />
        </main>
      )}

      {/* Game Over Modal */}
      {view === 'game' && showGameOverModal && (
        <GameOverModal
          status={status}
          onNewGame={handleNewGame}
          onClose={() => setShowGameOverModal(false)}
          showLichessAnalysis={gameMode === 'ai'}
          pgn={pgn}
          fen={fen}
        />
      )}
    </div>
  );
}
