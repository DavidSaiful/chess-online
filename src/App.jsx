import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Crown, Github, Home, Trophy, Wifi } from 'lucide-react';
import ChessBoardArea from './components/ChessBoardArea';
import Sidebar from './components/Sidebar';
import GameOverModal from './components/GameOverModal';
import Lobby from './components/Lobby';
import TournamentHub from './components/TournamentHub';
import {
  analyzePlayerMove,
  evaluateFenQuick,
  getAnalysisProfile,
  getBestMove,
  getPositionHint,
} from './engine/chessAI';
import { normalizeRoomCode, useMultiplayer } from './hooks/useMultiplayer';
import {
  finishTournamentMatch,
  normalizeTournamentId,
  submitTournamentMove,
  subscribeMatch,
} from './services/tournamentService';
import {
  findKingSquare,
  getCapturedPieces,
  getGameStatus,
  PIECE_NAMES_ID,
} from './utils/chessHelpers';
import { playBattleSound } from './utils/battleSounds';

function getInitialUrlParams() {
  if (typeof window === 'undefined') return { room: '', tournament: '' };
  const params = new URLSearchParams(window.location.search);
  return {
    room: normalizeRoomCode(params.get('room') || ''),
    tournament: normalizeTournamentId(params.get('tournament') || ''),
  };
}

export default function App() {
  const gameRef = useRef(new Chess());
  const [gameVersion, setGameVersion] = useState(0);

  const [initialParams] = useState(() => getInitialUrlParams());
  const [view, setView] = useState(() =>
    initialParams.tournament ? 'tournament' : 'lobby'
  ); // 'lobby' | 'tournament' | 'game'

  const [activeTournamentId, setActiveTournamentId] = useState(
    () => initialParams.tournament || ''
  );
  const [tournamentMatch, setTournamentMatch] = useState(null);

  const [gameMode, setGameMode] = useState('local'); // 'local' | 'ai' | 'online' | 'tournament'
  const [aiDifficulty, setAiDifficulty] = useState('medium');
  const [playerColor, setPlayerColor] = useState('w');
  const [boardOrientation, setBoardOrientation] = useState('white');

  const [turnTimeLimit, setTurnTimeLimit] = useState(0); // 0 (off) | 5 | 10 | 15
  const [timeLeft, setTimeLeft] = useState(0);
  const [timedOutColor, setTimedOutColor] = useState(null);
  const [resignedColor, setResignedColor] = useState(null);

  const [selectedSquare, setSelectedSquare] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [battleEvent, setBattleEvent] = useState(null);
  const [sessionScore, setSessionScore] = useState({ white: 0, black: 0 });
  const scoreRecordedRef = useRef(false);
  const soundEnabledRef = useRef(true);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const triggerBattleFx = useCallback((moveObj, chessInstance) => {
    if (!moveObj) return;
    const isCheckmate = chessInstance.isCheckmate();
    const isCheck = chessInstance.inCheck();
    const isCastle = moveObj.san === 'O-O' || moveObj.san === 'O-O-O';
    const isCapture = Boolean(moveObj.captured);
    const isPromotion = Boolean(moveObj.promotion);

    let type = 'move';
    let title = '';
    let square = moveObj.to;

    if (isCheckmate) {
      type = 'check';
      title = 'SKAKMAT! Kemenangan Mutlak!';
      square = findKingSquare(chessInstance, chessInstance.turn()) || moveObj.to;
      if (soundEnabledRef.current) playBattleSound('gameover');
    } else if (isCheck) {
      type = 'check';
      title = 'SKAK! Raja Terancam!';
      square = findKingSquare(chessInstance, chessInstance.turn()) || moveObj.to;
      if (soundEnabledRef.current) playBattleSound('check');
    } else if (isPromotion) {
      type = 'promotion';
      title = `PROMOSI! ${PIECE_NAMES_ID[moveObj.promotion] || 'Menteri'} Turun ke Medan!`;
      if (soundEnabledRef.current) playBattleSound('capture');
    } else if (isCapture) {
      type = 'capture';
      const attacker = PIECE_NAMES_ID[moveObj.piece] || 'Pasukan';
      const victim = PIECE_NAMES_ID[moveObj.captured] || 'Lawan';
      title = `SERANGAN! ${attacker} menaklukkan ${victim}!`;
      if (soundEnabledRef.current) playBattleSound('capture');
    } else if (isCastle) {
      type = 'castle';
      title = 'ROKADE! Benteng Pertahanan Aktif!';
      if (soundEnabledRef.current) playBattleSound('castle');
    } else {
      if (soundEnabledRef.current) playBattleSound('move');
    }

    if (type !== 'move') {
      setBattleEvent({
        id: `${Date.now()}-${Math.random()}`,
        type,
        square,
        title,
        attackerColor: moveObj.color,
      });
    }
  }, []);

  // Live analysis state (used exclusively in AI mode)
  const [showLiveAnalysis, setShowLiveAnalysis] = useState(true);
  const [evalScore, setEvalScore] = useState(0);
  const [lastAnalysis, setLastAnalysis] = useState(null);
  const [currentHint, setCurrentHint] = useState(null);
  const [isCalculatingHint, setIsCalculatingHint] = useState(false);
  const [analysisStats, setAnalysisStats] = useState({
    total: 0,
    best: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  });

  const hostColorRef = useRef('w');
  const turnTimeLimitRef = useRef(0);
  const lastMoveRef = useRef(null);
  const noticeTimerRef = useRef(null);
  const sendMessageRef = useRef(() => false);
  const tournamentMatchRef = useRef(null);

  useEffect(() => {
    tournamentMatchRef.current = tournamentMatch;
  }, [tournamentMatch]);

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
      setResignedColor(null);
      scoreRecordedRef.current = false;
      setShowGameOverModal(false);
      setTimeLeft(limit);
      setEvalScore(0);
      setLastAnalysis(null);
      setCurrentHint(null);
      setAnalysisStats({
        total: 0,
        best: 0,
        good: 0,
        inaccuracy: 0,
        mistake: 0,
        blunder: 0,
      });
      syncGame();
    },
    [syncGame]
  );

  // Subscribe to active Tournament Match in real-time (Firebase / Local DB)
  useEffect(() => {
    if (view !== 'game' || gameMode !== 'tournament' || !tournamentMatch?.tournamentId || !tournamentMatch?.matchId) {
      return;
    }

    const unsub = subscribeMatch(
      tournamentMatch.tournamentId,
      tournamentMatch.matchId,
      (remoteMatch) => {
        if (!remoteMatch) return;

        setTournamentMatch((prev) =>
          prev
            ? {
                ...prev,
                whiteName: remoteMatch.whiteName,
                blackName: remoteMatch.blackName,
                status: remoteMatch.status,
                winner: remoteMatch.winner,
                endReason: remoteMatch.endReason,
              }
            : prev
        );

        // Sync board position if remote FEN differs from local FEN
        if (remoteMatch.fen && remoteMatch.fen !== gameRef.current.fen()) {
          const nextChess = new Chess();
          if (remoteMatch.pgn) {
            try {
              nextChess.loadPgn(remoteMatch.pgn);
            } catch {
              nextChess.load(remoteMatch.fen);
            }
          } else {
            nextChess.load(remoteMatch.fen);
          }
          gameRef.current = nextChess;
          lastMoveRef.current = remoteMatch.lastMove || null;
          setLastMove(remoteMatch.lastMove || null);
          setTimeLeft(turnTimeLimitRef.current);
          syncGame();
        }

        // Sync remote finish (timeout or resign)
        if (remoteMatch.status === 'finished') {
          if (remoteMatch.endReason === 'timeout' && remoteMatch.winner) {
            setTimedOutColor(remoteMatch.winner === 'w' ? 'b' : 'w');
            setTimeLeft(0);
          } else if (remoteMatch.endReason === 'resign' && remoteMatch.winner) {
            setResignedColor(remoteMatch.winner === 'w' ? 'b' : 'w');
          }
        }
      }
    );

    return () => unsub?.();
  }, [view, gameMode, tournamentMatch?.tournamentId, tournamentMatch?.matchId, syncGame]);

  // Handle incoming real-time PeerJS messages (1v1 direct room)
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
        setResignedColor(null);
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
            triggerBattleFx(move, gameRef.current);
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
        setResignedColor(null);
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
  const isGameOver = isBoardGameOver || Boolean(timedOutColor) || Boolean(resignedColor);

  const status = useMemo(() => {
    if (resignedColor) {
      const winner = resignedColor === 'w' ? 'Hitam' : 'Putih';
      const loser = resignedColor === 'w' ? 'Putih' : 'Hitam';
      return {
        isOver: true,
        title: `${winner} Menang!`,
        subtitle: `${loser} menyatakan menyerah`,
        winner: resignedColor === 'w' ? 'b' : 'w',
        badge: 'Menyerah',
        tone: 'emerald',
      };
    }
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
  }, [gameVersion, timedOutColor, resignedColor]);

  const history = useMemo(() => game.history({ verbose: true }), [gameVersion]);
  const captured = useMemo(() => getCapturedPieces(game), [gameVersion]);
  const pgn = useMemo(() => game.pgn(), [gameVersion]);

  const isPlayerTurn =
    gameMode === 'local'
      ? true
      : gameMode === 'ai'
        ? turn === playerColor
        : gameMode === 'online'
          ? multiplayer.status === 'connected' && turn === playerColor
          : tournamentMatch?.status === 'playing' && turn === playerColor;

  // Per-turn countdown timer (5s / 10s / 15s)
  useEffect(() => {
    if (view !== 'game') return;
    if (turnTimeLimit <= 0) return;
    if (isGameOver) return;
    if (gameMode === 'online' && multiplayer.status !== 'connected') return;
    if (gameMode === 'tournament' && tournamentMatch?.status !== 'playing') return;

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
        } else if (
          gameMode === 'tournament' &&
          loser === playerColor &&
          tournamentMatchRef.current
        ) {
          finishTournamentMatch(
            tournamentMatchRef.current.tournamentId,
            tournamentMatchRef.current.matchId,
            {
              winner: loser === 'w' ? 'b' : 'w',
              endReason: 'timeout',
            }
          );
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
    tournamentMatch?.status,
    playerColor,
  ]);

  useEffect(() => {
    if (view === 'game' && status.isOver) {
      setShowGameOverModal(true);
      if (!scoreRecordedRef.current && (status.winner === 'w' || status.winner === 'b')) {
        scoreRecordedRef.current = true;
        setSessionScore((prev) => ({
          white: prev.white + (status.winner === 'w' ? 1 : 0),
          black: prev.black + (status.winner === 'b' ? 1 : 0),
        }));
      }
    } else {
      setShowGameOverModal(false);
    }
  }, [status.isOver, status.winner, view]);

  // Execute a local move and broadcast to PeerJS or Tournament Firebase DB
  const executeMove = useCallback(
    (from, to, promotion = 'q', broadcast = true) => {
      try {
        const fenBefore = gameRef.current.fen();
        const move = gameRef.current.move({ from, to, promotion });
        if (!move) return false;
        const fenAfter = gameRef.current.fen();
        const lm = { from: move.from, to: move.to };
        lastMoveRef.current = lm;
        setLastMove(lm);
        setPendingPromotion(null);
        setTimeLeft(turnTimeLimitRef.current);
        setCurrentHint(null);
        triggerBattleFx(move, gameRef.current);
        syncGame();

        // Live move analysis in AI mode (always strictly stronger than AI difficulty)
        if (gameMode === 'ai') {
          if (move.color === playerColor) {
            const analysis = analyzePlayerMove(
              fenBefore,
              move,
              fenAfter,
              aiDifficulty
            );
            setLastAnalysis(analysis);
            setEvalScore(analysis.evalScore);
            setAnalysisStats((prev) => ({
              ...prev,
              total: prev.total + 1,
              [analysis.quality.id]: (prev[analysis.quality.id] || 0) + 1,
            }));
          } else {
            setEvalScore(evaluateFenQuick(fenAfter));
          }
        }

        if (broadcast && gameMode === 'online') {
          multiplayer.sendMessage({
            type: 'move',
            from: move.from,
            to: move.to,
            promotion: move.promotion || promotion,
            san: move.san,
            fen: fenAfter,
          });
        } else if (broadcast && gameMode === 'tournament' && tournamentMatchRef.current) {
          const { tournamentId, matchId } = tournamentMatchRef.current;
          submitTournamentMove(tournamentId, matchId, {
            fen: fenAfter,
            pgn: gameRef.current.pgn(),
            lastMove: lm,
            turn: gameRef.current.turn(),
          });

          // If move ended the game (checkmate or draw), record result in tournament DB
          if (gameRef.current.isGameOver()) {
            const resultStatus = getGameStatus(gameRef.current);
            finishTournamentMatch(tournamentId, matchId, {
              winner: resultStatus.winner || 'draw',
              endReason: gameRef.current.isCheckmate() ? 'checkmate' : 'draw',
            });
          }
        }
        return true;
      } catch {
        return false;
      }
    },
    [syncGame, gameMode, playerColor, aiDifficulty, multiplayer]
  );

  const coachProfile = useMemo(
    () => getAnalysisProfile(aiDifficulty),
    [aiDifficulty]
  );

  const handleRequestHint = useCallback(() => {
    if (
      gameMode !== 'ai' ||
      isGameOver ||
      isAiThinking ||
      !isPlayerTurn ||
      isCalculatingHint
    ) {
      return;
    }
    const targetFen = gameRef.current.fen();
    setIsCalculatingHint(true);
    setTimeout(() => {
      const hint = getPositionHint(targetFen, aiDifficulty);
      if (hint && gameRef.current.fen() === targetFen) {
        setCurrentHint(hint);
        setShowLiveAnalysis(true);
      }
      setIsCalculatingHint(false);
    }, 20);
  }, [
    gameMode,
    isGameOver,
    isAiThinking,
    isPlayerTurn,
    isCalculatingHint,
    aiDifficulty,
  ]);

  // Trigger AI move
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
    if (gameMode === 'tournament') {
      setShowGameOverModal(false);
      setView('tournament');
      return;
    }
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
    if (isAiThinking || gameMode === 'online' || gameMode === 'tournament') return;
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
    setResignedColor(null);
    setTimeLeft(turnTimeLimitRef.current);
    setCurrentHint(null);
    if (gameMode === 'ai') {
      setEvalScore(evaluateFenQuick(gameRef.current.fen()));
    }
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

  // Lobby & Tournament entry handlers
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

  const handleEnterTournamentMatch = useCallback(
    (tournament, match, player) => {
      multiplayer.leaveRoom();
      const myColor = match.whiteId === player.id ? 'w' : 'b';
      const limit = tournament.turnTimeLimit || 0;

      const chess = new Chess();
      if (match.pgn) {
        try {
          chess.loadPgn(match.pgn);
        } catch {
          if (match.fen) chess.load(match.fen);
        }
      } else if (match.fen) {
        chess.load(match.fen);
      }

      gameRef.current = chess;
      lastMoveRef.current = match.lastMove || null;
      turnTimeLimitRef.current = limit;

      setTurnTimeLimit(limit);
      setTimeLeft(limit);
      setTimedOutColor(null);
      setResignedColor(null);
      setLastMove(match.lastMove || null);
      setPendingPromotion(null);
      setPlayerColor(myColor);
      setBoardOrientation(myColor === 'w' ? 'white' : 'black');
      setGameMode('tournament');
      setActiveTournamentId(tournament.id);
      setTournamentMatch({
        tournamentId: tournament.id,
        tournamentName: tournament.name,
        matchId: match.id,
        whiteName: match.whiteName,
        blackName: match.blackName,
        status: match.status,
        winner: match.winner,
        endReason: match.endReason,
      });
      syncGame();
      setView('game');
    },
    [multiplayer, syncGame]
  );

  const handleResignTournament = useCallback(async () => {
    if (!tournamentMatchRef.current) return;
    setResignedColor(playerColor);
    await finishTournamentMatch(
      tournamentMatchRef.current.tournamentId,
      tournamentMatchRef.current.matchId,
      {
        winner: playerColor === 'w' ? 'b' : 'w',
        endReason: 'resign',
      }
    );
  }, [playerColor]);

  const handleBackToLobby = useCallback(() => {
    multiplayer.leaveRoom();
    setSyncNotice('');
    setTimedOutColor(null);
    setResignedColor(null);
    setTournamentMatch(null);
    setView('lobby');
    if (
      typeof window !== 'undefined' &&
      (window.location.search.includes('room=') ||
        window.location.search.includes('tournament='))
    ) {
      const url = new URL(window.location.href);
      url.searchParams.delete('room');
      url.searchParams.delete('tournament');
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

  // Live analysis arrows directly on the chessboard (ONLY in AI mode)
  const analysisArrows = useMemo(() => {
    if (gameMode !== 'ai' || !showLiveAnalysis) return [];

    if (currentHint) {
      return [
        {
          startSquare: currentHint.from,
          endSquare: currentHint.to,
          color: 'rgba(56, 189, 248, 0.9)',
        },
      ];
    }

    if (!lastAnalysis) return [];

    const arrows = [];
    if (lastAnalysis.suggestion) {
      // Suboptimal move played (red/orange) + recommended better move (green)
      arrows.push({
        startSquare: lastAnalysis.from,
        endSquare: lastAnalysis.to,
        color:
          lastAnalysis.quality.id === 'blunder'
            ? 'rgba(244, 63, 94, 0.78)'
            : 'rgba(251, 146, 60, 0.78)',
      });
      arrows.push({
        startSquare: lastAnalysis.suggestion.from,
        endSquare: lastAnalysis.suggestion.to,
        color: 'rgba(16, 185, 129, 0.92)',
      });
    } else {
      arrows.push({
        startSquare: lastAnalysis.from,
        endSquare: lastAnalysis.to,
        color: 'rgba(16, 185, 129, 0.75)',
      });
    }
    return arrows;
  }, [gameMode, showLiveAnalysis, currentHint, lastAnalysis]);

  const modeBadgeLabel =
    gameMode === 'tournament'
      ? `Turnamen • ${tournamentMatch?.tournamentId || ''}`
      : gameMode === 'online'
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
            onClick={view !== 'lobby' ? handleBackToLobby : undefined}
            className={`flex items-center gap-2.5 text-left ${
              view !== 'lobby' ? 'cursor-pointer group' : 'cursor-default'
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
                Papan Catur Online • AI, Multiplayer &amp; Open Turnamen
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            {view === 'game' && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#151922] px-3 py-1 text-[11px] text-slate-300">
                {gameMode === 'tournament' ? (
                  <Trophy className="h-3 w-3 text-amber-400" />
                ) : gameMode === 'online' ? (
                  <Wifi className="h-3 w-3 text-emerald-400" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                )}
                {modeBadgeLabel}
              </span>
            )}

            {view !== 'tournament' && (
              <button
                type="button"
                onClick={() => {
                  multiplayer.leaveRoom();
                  setView('tournament');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Turnamen</span>
              </button>
            )}

            {view !== 'lobby' && (
              <button
                type="button"
                onClick={handleBackToLobby}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#151922] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-emerald-500/50 hover:text-white transition-colors cursor-pointer"
              >
                <Home className="h-3.5 w-3.5 text-emerald-400" />
                <span>Lobi</span>
              </button>
            )}

            <a
              href="https://github.com/DavidSaiful/chess-online"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#151922] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
              title="Repositori GitHub"
            >
              <Github className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {view === 'lobby' ? (
        <Lobby
          initialJoinCode={initialParams.room}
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
          onOpenTournament={() => setView('tournament')}
        />
      ) : view === 'tournament' ? (
        <TournamentHub
          initialTournamentId={initialParams.tournament}
          activeTournamentId={activeTournamentId}
          onSelectTournamentId={setActiveTournamentId}
          onEnterMatch={handleEnterTournamentMatch}
          onBackToLobby={handleBackToLobby}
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
              tournamentMatch={tournamentMatch}
              analysisArrows={analysisArrows}
              battleEvent={battleEvent}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((v) => !v)}
              sessionScore={sessionScore}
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
            tournamentMatch={tournamentMatch}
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
            onBackToTournament={() => setView('tournament')}
            onResignTournament={handleResignTournament}
            liveAnalysis={{
              enabled: showLiveAnalysis,
              onToggleEnabled: () => setShowLiveAnalysis((v) => !v),
              evalScore,
              lastAnalysis,
              currentHint,
              onRequestHint: handleRequestHint,
              canRequestHint: !isGameOver && !isAiThinking && isPlayerTurn,
              isCalculatingHint,
              coachLevelLabel: coachProfile.label,
              stats: analysisStats,
            }}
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
          primaryActionLabel={
            gameMode === 'tournament' ? 'Kembali ke Turnamen' : 'Main Lagi'
          }
        />
      )}
    </div>
  );
}
