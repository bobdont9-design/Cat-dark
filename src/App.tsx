import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  BOARD_SIZE,
  CAT_PALETTES,
  type BoardCell,
  type GameState,
  type HintMove,
  type SealCell,
  type TrayPiece,
} from './game/types';
import { getLevelConfig } from './game/levels';
import {
  buildLevelState,
  calculateLevelProgress,
  canPlacePiece,
  cellKey,
  findBestHintMove,
  generateFairTray,
  getInitialLevelTray,
  getPreviewClearedLines,
  getValidPlacements,
  hasAnyValidMove,
  placePieceAndResolve,
  shatterCrowdedLines,
} from './game/rules';
import { audioEngine } from './game/audio';
import { UI_SPRITES } from './game/sprites';
import { AmbientCanvas, type AmbientCanvasHandle } from './components/AmbientCanvas';
import { BoardView } from './components/BoardView';
import { PieceMiniPreview, TrayView } from './components/TrayView';
import { CornerBranches, TitleEmblem } from './components/TitleEmblem';
import { FullscreenIcon, LifePawIcon, SoundIcon } from './components/HudIcons';
import { GameOverModal, PauseModal, RulesModal, VictoryModal } from './components/GameModals';

const STORAGE_BEST_SCORE = 'tenilap_best_score_v1';
const STORAGE_MAX_LEVEL = 'tenilap_max_level_v1';

interface FloatBanner {
  id: number;
  text: string;
  tone: 'gold' | 'crimson' | 'emerald';
}

interface FrozenSummary {
  level: number;
  chapter: string;
  score: number;
  bestScore: number;
  progress: number;
  linesCleared: number;
  sealsBroken: number;
}

function readNumberStorage(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeNumberStorage(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const initialLevelConfig = useMemo(() => getLevelConfig(1), []);
  const initialTitleBoard = useMemo(() => buildLevelState(initialLevelConfig), [initialLevelConfig]);

  const [gameState, setGameState] = useState<GameState>('title');
  const [showRules, setShowRules] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [level, setLevel] = useState(1);
  const [totalScore, setTotalScore] = useState(0);
  const [levelScore, setLevelScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => readNumberStorage(STORAGE_BEST_SCORE, 0));
  const [highestLevel, setHighestLevel] = useState(() => readNumberStorage(STORAGE_MAX_LEVEL, 1));
  const [lives, setLives] = useState(3);
  const [comboStreak, setComboStreak] = useState(0);
  const [linesClearedTotal, setLinesClearedTotal] = useState(0);
  const [sealsBrokenTotal, setSealsBrokenTotal] = useState(0);

  const [board, setBoard] = useState<(BoardCell | null)[][]>(initialTitleBoard.board);
  const [seals, setSeals] = useState<Record<string, SealCell>>(initialTitleBoard.seals);
  const [tray, setTray] = useState<(TrayPiece | null)[]>(() =>
    getInitialLevelTray(1, initialTitleBoard.board)
  );

  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [draggingSlot, setDraggingSlot] = useState<number | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [hoverAnchor, setHoverAnchor] = useState<{ row: number; col: number } | null>(null);

  const [clearingKeys, setClearingKeys] = useState<Set<string>>(new Set());
  const [brokenSealKeys, setBrokenSealKeys] = useState<Set<string>>(new Set());
  const [recentPlacedKeys, setRecentPlacedKeys] = useState<Set<string>>(new Set());
  const [hintMove, setHintMove] = useState<HintMove | null>(null);
  const [shaking, setShaking] = useState(false);
  const [floatBanner, setFloatBanner] = useState<FloatBanner | null>(null);
  const [frozenSummary, setFrozenSummary] = useState<FrozenSummary | null>(null);
  const [titleTilt, setTitleTilt] = useState({ x: 0, y: 0 });

  const boardRef = useRef<HTMLDivElement | null>(null);
  const ambientRef = useRef<AmbientCanvasHandle | null>(null);
  const bannerSeqRef = useRef(1);
  const timersRef = useRef<number[]>([]);
  const dragStartRef = useRef<{ slot: number; x: number; y: number; moved: boolean } | null>(null);
  const resolvingRef = useRef(false);

  const levelConfig = useMemo(() => getLevelConfig(level), [level]);
  const progress = useMemo(
    () => calculateLevelProgress(levelScore, levelConfig.targetScore),
    [levelScore, levelConfig.targetScore]
  );

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearPendingTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const pushBanner = useCallback(
    (text: string, tone: FloatBanner['tone'] = 'gold') => {
      const id = bannerSeqRef.current++;
      setFloatBanner({ id, text, tone });
      scheduleTimer(() => {
        setFloatBanner((curr) => (curr?.id === id ? null : curr));
      }, 1150);
    },
    [scheduleTimer]
  );

  // Sync game state to document.body.dataset.state for shell / automated verification
  useEffect(() => {
    const mapped =
      gameState === 'victory' || gameState === 'gameover' ? 'gameover' : gameState;
    document.body.dataset.state = mapped;
  }, [gameState]);

  // Clear timers on unmount
  useEffect(() => () => clearPendingTimers(), [clearPendingTimers]);

  const startLevel = useCallback(
    (targetLevel: number, keepTotalScore = false) => {
      clearPendingTimers();
      resolvingRef.current = false;
      const cfg = getLevelConfig(targetLevel);
      const { board: nextBoard, seals: nextSeals } = buildLevelState(cfg);
      const nextTray = getInitialLevelTray(targetLevel, nextBoard);

      setLevel(cfg.level);
      if (!keepTotalScore) {
        setTotalScore(0);
        setLinesClearedTotal(0);
        setSealsBrokenTotal(0);
      }
      setLevelScore(0);
      setLives(cfg.startingLives);
      setComboStreak(0);
      setBoard(nextBoard);
      setSeals(nextSeals);
      setTray(nextTray);
      setSelectedSlot(null);
      setDraggingSlot(null);
      setDragPos(null);
      setHoverAnchor(null);
      setClearingKeys(new Set());
      setBrokenSealKeys(new Set());
      setRecentPlacedKeys(new Set());
      setHintMove(null);
      setShaking(false);
      setFloatBanner(null);
      setFrozenSummary(null);
      setShowRules(false);
      setGameState('playing');

      if (cfg.level > highestLevel) {
        setHighestLevel(cfg.level);
        writeNumberStorage(STORAGE_MAX_LEVEL, cfg.level);
      }
    },
    [clearPendingTimers, highestLevel]
  );

  // Support ?autostart=1 to jump directly into active gameplay
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startLevel(1, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = audioEngine.toggleMute();
    setMuted(next);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) {
          Promise.resolve(doc.exitFullscreen()).catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          doc.webkitExitFullscreen();
        }
      } else if (el.requestFullscreen) {
        Promise.resolve(el.requestFullscreen()).catch(() => {});
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside restricted iframes
    }
  }, []);

  const handleTriggerHint = useCallback(() => {
    if (gameState !== 'playing') return;
    const hint = findBestHintMove(board, seals, tray);
    if (!hint) {
      audioEngine.playInvalid();
      return;
    }
    audioEngine.playHint();
    setHintMove(hint);
    setSelectedSlot(hint.trayIndex);
    setHoverAnchor({ row: hint.row, col: hint.col });
  }, [gameState, board, seals, tray]);

  const activeSlot = draggingSlot ?? selectedSlot;
  const activePiece = activeSlot !== null ? tray[activeSlot] ?? null : null;

  const hoverValid = useMemo(() => {
    if (!activePiece || !hoverAnchor) return false;
    return canPlacePiece(board, activePiece, hoverAnchor.row, hoverAnchor.col);
  }, [activePiece, hoverAnchor, board]);

  const previewClears = useMemo(() => {
    if (!activePiece || !hoverAnchor || !hoverValid) {
      return { rows: [] as number[], cols: [] as number[] };
    }
    return getPreviewClearedLines(board, activePiece, hoverAnchor.row, hoverAnchor.col);
  }, [activePiece, hoverAnchor, hoverValid, board]);

  const unplayableSlots = useMemo(() => {
    const set = new Set<number>();
    tray.forEach((p, idx) => {
      if (p && getValidPlacements(board, p).length === 0) {
        set.add(idx);
      }
    });
    return set;
  }, [board, tray]);

  const screenToBoardAnchor = useCallback(
    (clientX: number, clientY: number, piece: TrayPiece): { row: number; col: number } | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      // Slightly generous hit margin while dragging
      const pad = 28;
      if (
        clientX < rect.left - pad ||
        clientX > rect.right + pad ||
        clientY < rect.top - pad ||
        clientY > rect.bottom + pad
      ) {
        return null;
      }
      const cellW = rect.width / BOARD_SIZE;
      const cellH = rect.height / BOARD_SIZE;
      // Offset upward slightly on touch so the finger doesn't hide the block
      const centerCol = (clientX - rect.left) / cellW - 0.5;
      const centerRow = (clientY - rect.top) / cellH - 0.5;
      const anchorCol = Math.round(centerCol - (piece.cols - 1) / 2);
      const anchorRow = Math.round(centerRow - (piece.rows - 1) / 2);
      return {
        row: Math.max(0, Math.min(BOARD_SIZE - 1, anchorRow)),
        col: Math.max(0, Math.min(BOARD_SIZE - 1, anchorCol)),
      };
    },
    []
  );

  const attemptPlacePiece = useCallback(
    (slotIdx: number, anchorRow: number, anchorCol: number) => {
      if (gameState !== 'playing' || resolvingRef.current) return;
      const piece = tray[slotIdx];
      if (!piece) return;

      if (!canPlacePiece(board, piece, anchorRow, anchorCol)) {
        audioEngine.playInvalid();
        setShaking(true);
        scheduleTimer(() => setShaking(false), 240);
        return;
      }

      const prevBest = bestScore;
      const res = placePieceAndResolve(board, seals, piece, anchorRow, anchorCol, comboStreak);
      const nextTotalScore = totalScore + res.scoreGain;
      const nextLevelScore = levelScore + res.scoreGain;
      const nextLinesTotal = linesClearedTotal + res.linesCleared;
      const nextSealsTotal = sealsBrokenTotal + res.brokenSeals.length;

      if (nextTotalScore > prevBest) {
        setBestScore(nextTotalScore);
        writeNumberStorage(STORAGE_BEST_SCORE, nextTotalScore);
      }

      // Visual feedback on placement
      audioEngine.playPlace(res.placedCellsCount);
      setHintMove(null);
      setSelectedSlot(null);
      setHoverAnchor(null);

      const placedSet = new Set(
        piece.cells.map((sc) => cellKey(anchorRow + sc.dr, anchorCol + sc.dc))
      );
      setRecentPlacedKeys(placedSet);
      scheduleTimer(() => setRecentPlacedKeys(new Set()), 220);

      // Emit gentle particle burst at placed tile center
      const rect = boardRef.current?.getBoundingClientRect();
      if (rect) {
        const cx = rect.left + ((anchorCol + piece.cols / 2) / BOARD_SIZE) * rect.width;
        const cy = rect.top + ((anchorRow + piece.rows / 2) / BOARD_SIZE) * rect.height;
        ambientRef.current?.burst(cx, cy, CAT_PALETTES[piece.color].particle, 10);
      }

      // Update tray
      let nextTray = tray.map((item, idx) => (idx === slotIdx ? null : item));
      const allEmpty = nextTray.every((item) => item === null);

      const finalizeTurn = (finalBoard: (BoardCell | null)[][], finalSeals: Record<string, SealCell>) => {
        setBoard(finalBoard);
        setSeals(finalSeals);
        setTotalScore(nextTotalScore);
        setLevelScore(nextLevelScore);
        setLinesClearedTotal(nextLinesTotal);
        setSealsBrokenTotal(nextSealsTotal);

        const nextProgress = calculateLevelProgress(nextLevelScore, levelConfig.targetScore);

        // Victory check
        if (nextProgress >= 100) {
          audioEngine.playVictory();
          setFrozenSummary({
            level: levelConfig.level,
            chapter: levelConfig.chapter,
            score: nextTotalScore,
            bestScore: Math.max(prevBest, nextTotalScore),
            progress: 100,
            linesCleared: nextLinesTotal,
            sealsBroken: nextSealsTotal,
          });
          setTray(nextTray);
          resolvingRef.current = false;
          scheduleTimer(() => setGameState('victory'), 280);
          return;
        }

        // Refill tray if all 3 placed
        if (allEmpty) {
          nextTray = generateFairTray(finalBoard, Math.random, levelConfig.level);
        }
        setTray(nextTray);

        // Check if any valid move remains; otherwise trigger Life Shatter or Game Over
        if (!hasAnyValidMove(finalBoard, nextTray)) {
          if (lives > 1) {
            const nextLives = lives - 1;
            setLives(nextLives);
            audioEngine.playShatterLife();
            setShaking(true);
            pushBanner('Разлом! −1 жизнь', 'crimson');

            const shattered = shatterCrowdedLines(finalBoard, finalSeals);
            if (rect) {
              ambientRef.current?.clearSweep(rect, '#e07a7a');
            }
            scheduleTimer(() => {
              setBoard(shattered.board);
              setSeals(shattered.seals);
              setShaking(false);
              if (!hasAnyValidMove(shattered.board, nextTray)) {
                const rescuedTray = generateFairTray(
                  shattered.board,
                  Math.random,
                  levelConfig.level
                );
                setTray(rescuedTray);
              }
              resolvingRef.current = false;
            }, 340);
            return;
          }

          // Out of lives -> Game Over
          setLives(0);
          audioEngine.playGameOver();
          setFrozenSummary({
            level: levelConfig.level,
            chapter: levelConfig.chapter,
            score: nextTotalScore,
            bestScore: Math.max(prevBest, nextTotalScore),
            progress: nextProgress,
            linesCleared: nextLinesTotal,
            sealsBroken: nextSealsTotal,
          });
          resolvingRef.current = false;
          scheduleTimer(() => setGameState('gameover'), 420);
          return;
        }

        resolvingRef.current = false;
      };

      // Handle line clears with dramatic flash & sound
      if (res.linesCleared > 0) {
        resolvingRef.current = true;
        setComboStreak((c) => c + 1);
        audioEngine.playLineClear(res.linesCleared, comboStreak);
        if (res.brokenSeals.length > 0) {
          audioEngine.playSealBreak();
          setBrokenSealKeys(new Set(res.brokenSeals.map((s) => cellKey(s.r, s.c))));
          scheduleTimer(() => setBrokenSealKeys(new Set()), 360);
        }

        const cKeys = new Set(res.clearedCells.map((cc) => cellKey(cc.r, cc.c)));
        setClearingKeys(cKeys);
        setShaking(res.linesCleared >= 2 || res.brokenSeals.length > 0);

        if (rect) {
          ambientRef.current?.clearSweep(
            rect,
            res.brokenSeals.length > 0 ? '#f4cc7c' : '#d89b52'
          );
        }

        if (res.brokenSeals.length > 0) {
          pushBanner(`Печать снята! +${res.scoreGain}`, 'gold');
        } else if (res.linesCleared >= 2) {
          pushBanner(`Двойной разряд! +${res.scoreGain}`, 'gold');
        } else if (comboStreak >= 1) {
          pushBanner(`Комбо ×${comboStreak + 1}! +${res.scoreGain}`, 'emerald');
        } else {
          pushBanner(`+${res.scoreGain}`, 'gold');
        }

        scheduleTimer(() => {
          setClearingKeys(new Set());
          setShaking(false);
          finalizeTurn(res.board, res.seals);
        }, 250);
      } else {
        setComboStreak(0);
        if (res.primedSeals.length > 0) {
          pushBanner(`+${res.scoreGain} · Очистите линию`, 'gold');
        }
        finalizeTurn(res.board, res.seals);
      }
    },
    [
      gameState,
      tray,
      board,
      seals,
      bestScore,
      comboStreak,
      totalScore,
      levelScore,
      linesClearedTotal,
      sealsBrokenTotal,
      levelConfig,
      lives,
      pushBanner,
      scheduleTimer,
    ]
  );

  // Global pointer drag handlers for buttery drag-and-drop placement
  useEffect(() => {
    if (gameState !== 'playing') return;

    const handlePointerMove = (e: PointerEvent) => {
      const start = dragStartRef.current;
      if (!start) return;
      const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (!start.moved && dist > 6) {
        start.moved = true;
        setDraggingSlot(start.slot);
        setSelectedSlot(start.slot);
        audioEngine.playPick();
      }
      if (start.moved) {
        const piece = tray[start.slot];
        setDragPos({ x: e.clientX, y: e.clientY });
        if (piece) {
          setHoverAnchor(screenToBoardAnchor(e.clientX, e.clientY, piece));
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const start = dragStartRef.current;
      dragStartRef.current = null;
      if (!start) return;

      if (start.moved) {
        const piece = tray[start.slot];
        const anchor = piece ? screenToBoardAnchor(e.clientX, e.clientY, piece) : null;
        setDraggingSlot(null);
        setDragPos(null);
        if (anchor && piece && canPlacePiece(board, piece, anchor.row, anchor.col)) {
          attemptPlacePiece(start.slot, anchor.row, anchor.col);
        } else {
          setHoverAnchor(null);
        }
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [gameState, tray, board, screenToBoardAnchor, attemptPlacePiece]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showRules) {
        if (e.key === 'Escape' || e.key === 'Enter') {
          setShowRules(false);
        }
        return;
      }

      if (e.key === 'f' || e.key === 'F' || e.key === 'а' || e.key === 'А') {
        handleToggleFullscreen();
        return;
      }

      if (gameState === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startLevel(1, false);
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') {
        handleToggleMute();
        return;
      }

      if (gameState === 'paused') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === 'з') {
          setGameState('playing');
        } else if (e.key === 'r' || e.key === 'R') {
          startLevel(level, false);
        }
        return;
      }

      if (gameState === 'victory') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startLevel(level + 1, true);
        }
        return;
      }

      if (gameState === 'gameover') {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          startLevel(level, false);
        }
        return;
      }

      // Playing shortcuts
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === 'з') {
        setGameState('paused');
        return;
      }
      if (e.key === 'h' || e.key === 'H' || e.key === 'р' || e.key === 'Р') {
        handleTriggerHint();
        return;
      }
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        if (tray[idx]) {
          audioEngine.playPick();
          setSelectedSlot(idx);
          const valid = getValidPlacements(board, tray[idx]!);
          if (valid.length > 0) setHoverAnchor(valid[0]);
        }
        return;
      }

      if (selectedSlot !== null && tray[selectedSlot]) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const base = hoverAnchor ?? { row: 0, col: 0 };
          const dr = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
          const dc = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
          setHoverAnchor({
            row: Math.max(0, Math.min(BOARD_SIZE - 1, base.row + dr)),
            col: Math.max(0, Math.min(BOARD_SIZE - 1, base.col + dc)),
          });
        } else if (e.key === 'Enter' && hoverAnchor) {
          e.preventDefault();
          attemptPlacePiece(selectedSlot, hoverAnchor.row, hoverAnchor.col);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState,
    showRules,
    level,
    tray,
    board,
    selectedSlot,
    hoverAnchor,
    startLevel,
    handleToggleMute,
    handleToggleFullscreen,
    handleTriggerHint,
    attemptPlacePiece,
  ]);

  const handleSelectTraySlot = useCallback(
    (idx: number) => {
      if (gameState !== 'playing' || !tray[idx]) return;
      audioEngine.playPick();
      setSelectedSlot((curr) => (curr === idx ? null : idx));
    },
    [gameState, tray]
  );

  const handleStartDrag = useCallback(
    (slotIdx: number, e: ReactPointerEvent<HTMLButtonElement>) => {
      if (gameState !== 'playing' || !tray[slotIdx]) return;
      dragStartRef.current = {
        slot: slotIdx,
        x: e.clientX,
        y: e.clientY,
        moved: false,
      };
    },
    [gameState, tray]
  );

  const handleBoardCellClick = useCallback(
    (row: number, col: number) => {
      if (gameState !== 'playing' || selectedSlot === null) return;
      attemptPlacePiece(selectedSlot, row, col);
    },
    [gameState, selectedSlot, attemptPlacePiece]
  );

  return (
    <div
      className="gothic-backdrop relative w-full h-dvh overflow-hidden flex flex-col items-center justify-center"
      onMouseMove={(e) => {
        if (gameState !== 'title') return;
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        setTitleTilt({ x: nx * 5, y: ny * -5 });
      }}
    >
      {/* Isolated ambient particles & clear bursts */}
      <AmbientCanvas ref={ambientRef} />

      {/* Subtle gothic branches framing the viewport corners */}
      <CornerBranches />

      {/* Title Screen */}
      {gameState === 'title' && (
        <main className="relative z-10 w-full max-w-5xl px-5 sm:px-8 h-full flex flex-col justify-between py-6 sm:py-8">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              handleToggleFullscreen();
            }}
            aria-label={isFullscreen ? 'Выйти из полного экрана (F)' : 'На весь экран (F)'}
            title={isFullscreen ? 'Выйти из полного экрана (F)' : 'На весь экран (F)'}
            className="fixed top-4 right-4 z-20 w-10 h-10 rounded-full bg-[#1e1b18] hover:bg-[#2a2520] flex items-center justify-center transition-colors cursor-pointer"
            style={{ boxShadow: 'inset 0 1px 0 rgba(232,204,158,0.18), 0 0 0 1.5px rgba(128,108,82,0.55), 0 4px 10px rgba(0,0,0,0.65)' }}
          >
            <FullscreenIcon active={isFullscreen} className="w-5 h-5" />
          </button>

          <div className="flex-1 flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-14 min-h-0">
            {/* Calm negative-space Title Emblem & primary CTA */}
            <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
              <TitleEmblem className="w-[280px] sm:w-[340px] lg:w-[390px] h-auto drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)]" />

              <div className="mt-4 flex flex-col sm:flex-row items-center gap-3 w-full max-w-[300px] lg:max-w-[340px]">
                <button
                  type="button"
                  data-start="true"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    startLevel(1, false);
                  }}
                  className="w-full sm:flex-1 py-3.5 px-7 rounded-xl font-semibold text-lg tracking-wide text-[#fff5e2] transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
                  style={{
                    background: '#a65a24',
                    boxShadow:
                      '0 10px 26px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,222,168,0.42), 0 0 0 1px rgba(226,176,106,0.45)',
                  }}
                >
                  Играть
                </button>
                <button
                  type="button"
                  onClick={() => setShowRules(true)}
                  className="w-full sm:w-auto py-3.5 px-5 rounded-xl font-medium text-base text-[#dcccb2] bg-[#1a1d26] hover:bg-[#242834] transition-colors cursor-pointer"
                  style={{
                    boxShadow: 'inset 0 1px 0 rgba(255,240,210,0.12), 0 0 0 1px rgba(164,132,88,0.28)',
                  }}
                >
                  Правила
                </button>
              </div>

              {bestScore > 0 && (
                <p className="mt-3 text-sm text-[#b39d7e] tabular-nums">
                  Лучший счёт: {bestScore} · Уровень: {highestLevel}
                </p>
              )}
            </div>

            {/* Live gothic board showcase reacting gently to pointer parallax */}
            <div
              className="hidden sm:block w-[290px] md:w-[340px] lg:w-[390px] shrink-0 transition-transform duration-200 ease-out"
              style={{
                transform: `perspective(900px) rotateY(${titleTilt.x}deg) rotateX(${titleTilt.y}deg)`,
              }}
              aria-hidden="true"
            >
              <BoardView
                board={initialTitleBoard.board}
                seals={initialTitleBoard.seals}
                activePiece={null}
                hoverAnchor={null}
                hoverValid={false}
                previewClearRows={[]}
                previewClearCols={[]}
                clearingKeys={new Set()}
                brokenSealKeys={new Set()}
                recentPlacedKeys={new Set()}
                hintMove={null}
                hintPiece={null}
                shaking={false}
                interactive={false}
              />
            </div>
          </div>

          <p className="text-center text-xs sm:text-sm text-[#9c8d77]/85 tracking-wide">
            Перетаскивание или клик · H Подсказка · F Полный экран · P Пауза · M Звук
          </p>
        </main>
      )}

      {/* Active Gameplay Shell — Powered by the user's gothic painted sprite sheet */}
      {gameState !== 'title' && (
        <main className="relative z-10 w-full max-w-[560px] sm:max-w-[620px] h-full flex flex-col items-center justify-between px-3 sm:px-5 pb-3 sm:pb-4 pt-0">
          {/* Top HUD: Score wood plaque (left) · Hanging Level shield (center) · Lives capsule & iron buttons (right) */}
          <header className="w-full flex items-start justify-between gap-1.5 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-2 shrink-0">
            {/* Score wooden banner */}
            <div className="pt-2 sm:pt-2.5 sm:justify-self-start shrink-0">
              <div className="relative w-[106px] sm:w-[144px] h-[36px] sm:h-[44px] flex flex-col items-center justify-center px-2.5 sm:px-3">
                <img
                  src={UI_SPRITES.plaqueScore}
                  alt=""
                  draggable={false}
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.72)]"
                />
                <span className="relative z-10 text-[9px] sm:text-[10px] font-semibold text-[#cbb48c] leading-none tracking-wide">
                  Счёт
                </span>
                <span
                  data-testid="score-value"
                  className="relative z-10 font-display text-lg sm:text-xl font-bold text-[#f4e4c4] tabular-nums leading-none mt-0.5"
                  style={{ textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}
                >
                  {totalScore}
                </span>
              </div>
            </div>

            {/* Center hanging Level shield banner */}
            <div className="relative w-[80px] sm:w-[94px] h-[58px] sm:h-[68px] flex flex-col items-center justify-center pb-1.5 sm:justify-self-center shrink-0">
              <img
                src={UI_SPRITES.plaqueLevel}
                alt=""
                draggable={false}
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.78)]"
              />
              <span className="relative z-10 text-[9px] sm:text-[11px] font-semibold text-[#dec08c] leading-none">
                Уровень
              </span>
              <span
                data-testid="level-value"
                className="relative z-10 font-display text-xl sm:text-[26px] font-bold text-[#fff2d6] tabular-nums leading-none mt-0.5"
                style={{ textShadow: '0 2px 5px rgba(0,0,0,0.92)' }}
              >
                {levelConfig.level}
              </span>
            </div>

            {/* Right lives capsule + real circular iron buttons */}
            <div className="pt-2 sm:pt-2.5 flex items-center gap-1 sm:gap-1 sm:justify-self-end shrink-0">
              <div
                className="relative w-[74px] sm:w-[82px] h-[32px] sm:h-[36px] flex items-center justify-center gap-0.5 px-1.5 sm:px-2"
                aria-label={`Жизни: ${lives} из 3`}
                data-testid="lives-value"
              >
                <img
                  src={UI_SPRITES.livesCapsule}
                  alt=""
                  draggable={false}
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.72)]"
                />
                <div className="relative z-10 flex items-center gap-0.5">
                  {[0, 1, 2].map((i) => (
                    <LifePawIcon key={i} filled={i < lives} className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                  ))}
                </div>
              </div>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleTriggerHint();
                }}
                aria-label="Подсказка (H)"
                title="Подсказка (H)"
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full hover:scale-105 active:scale-95 transition-transform flex items-center justify-center cursor-pointer"
              >
                <img
                  src={UI_SPRITES.btnHint}
                  alt=""
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
                />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleMute();
                }}
                aria-label={muted ? 'Включить звук (M)' : 'Выключить звук (M)'}
                title={muted ? 'Включить звук (M)' : 'Выключить звук (M)'}
                className="hidden sm:flex w-8 h-8 rounded-full bg-[#1e1b18] hover:bg-[#2a2520] items-center justify-center transition-colors cursor-pointer"
                style={{ boxShadow: 'inset 0 1px 0 rgba(232,204,158,0.18), 0 0 0 1.5px rgba(128,108,82,0.55), 0 4px 8px rgba(0,0,0,0.65)' }}
              >
                <SoundIcon muted={muted} className="w-4 h-4" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleFullscreen();
                }}
                aria-label={isFullscreen ? 'Выйти из полного экрана (F)' : 'На весь экран (F)'}
                title={isFullscreen ? 'Выйти из полного экрана (F)' : 'На весь экран (F)'}
                className="hidden sm:flex w-8 h-8 rounded-full bg-[#1e1b18] hover:bg-[#2a2520] items-center justify-center transition-colors cursor-pointer"
                style={{ boxShadow: 'inset 0 1px 0 rgba(232,204,158,0.18), 0 0 0 1.5px rgba(128,108,82,0.55), 0 4px 8px rgba(0,0,0,0.65)' }}
              >
                <FullscreenIcon active={isFullscreen} className="w-4 h-4" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setGameState('paused');
                }}
                aria-label="Настройки и пауза (P)"
                title="Настройки и пауза (P)"
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full hover:scale-105 active:scale-95 transition-transform flex items-center justify-center cursor-pointer"
              >
                <img
                  src={UI_SPRITES.btnSettings}
                  alt=""
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
                />
              </button>
            </div>
          </header>

          {/* Center column: Ornate Progress Bar + Chapter Ribbon + Board + Stone Tray */}
          <div className="w-full flex-1 flex flex-col items-center justify-center gap-2 sm:gap-2.5 min-h-0">
            {/* Ornate wrought-iron Progress Bar + Carved wood Chapter plaque */}
            <section className="w-full flex flex-col items-center shrink-0">
              <div
                className="relative w-full max-w-[330px] sm:max-w-[368px] aspect-[288/38] flex items-center justify-center"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Прогресс уровня"
              >
                <img
                  src={UI_SPRITES.progressFrame}
                  alt=""
                  draggable={false}
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0 drop-shadow-[0_5px_12px_rgba(0,0,0,0.75)]"
                />
                {/* Dynamic gold progress fill tucked strictly inside the wrought-iron trough */}
                <div className="absolute left-[11.2%] right-[11.2%] top-[33%] bottom-[33%] rounded-full overflow-hidden z-10 pointer-events-none">
                  <div
                    className="h-full w-full transition-transform duration-300 ease-out origin-left rounded-full"
                    style={{
                      transform: `scaleX(${progress / 100})`,
                      background: 'linear-gradient(180deg, #f2ca70 0%, #c88c34 55%, #8c541c 100%)',
                      boxShadow: 'inset 0 1px 0 rgba(255,246,204,0.6), 0 0 8px rgba(235,184,84,0.45)',
                    }}
                  />
                </div>
                <span
                  data-testid="progress-value"
                  className="relative z-20 text-[11px] sm:text-xs font-bold text-[#fff5e0] tabular-nums leading-none"
                  style={{ textShadow: '0 1px 4px rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.85)' }}
                >
                  {progress}%
                </span>
              </div>

              {/* Carved wooden Chapter banner */}
              <div className="relative mt-1 w-full max-w-[300px] sm:max-w-[336px] h-[44px] sm:h-[48px] flex items-center justify-center px-6">
                <img
                  src={UI_SPRITES.plaqueChapter}
                  alt=""
                  draggable={false}
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.72)]"
                />
                <h1
                  className="relative z-10 font-display text-xl sm:text-2xl font-bold tracking-wide text-[#f0dec0] leading-none whitespace-nowrap"
                  style={{ textShadow: '0 2px 5px rgba(0,0,0,0.92)' }}
                >
                  {levelConfig.chapter}
                </h1>
              </div>
            </section>

            {/* 6x6 Interactive Board Container */}
            <div className="relative w-full max-w-[446px] flex items-center justify-center">
              <BoardView
                ref={boardRef}
                board={board}
                seals={seals}
                activePiece={activePiece}
                hoverAnchor={hoverAnchor}
                hoverValid={hoverValid}
                previewClearRows={previewClears.rows}
                previewClearCols={previewClears.cols}
                clearingKeys={clearingKeys}
                brokenSealKeys={brokenSealKeys}
                recentPlacedKeys={recentPlacedKeys}
                hintMove={hintMove}
                hintPiece={hintMove ? tray[hintMove.trayIndex] ?? null : null}
                shaking={shaking}
                interactive={gameState === 'playing'}
                onCellHover={(r, c) => {
                  if (activePiece && draggingSlot === null) {
                    setHoverAnchor({ row: r, col: c });
                  }
                }}
                onBoardLeave={() => {
                  if (draggingSlot === null) {
                    setHoverAnchor(null);
                  }
                }}
                onCellClick={handleBoardCellClick}
              />

              {/* Floating combo / score / shatter feedback */}
              {floatBanner && (
                <div
                  key={floatBanner.id}
                  className="anim-float-banner absolute left-1/2 top-1/3 pointer-events-none z-40 px-4 py-1.5 rounded-full font-display text-xl sm:text-2xl font-bold whitespace-nowrap"
                  style={{
                    background:
                      floatBanner.tone === 'crimson'
                        ? 'rgba(116, 28, 36, 0.92)'
                        : floatBanner.tone === 'emerald'
                          ? 'rgba(26, 78, 56, 0.92)'
                          : 'rgba(84, 52, 22, 0.92)',
                    color: '#fff4da',
                    boxShadow:
                      '0 8px 22px rgba(0,0,0,0.6), 0 0 0 1px rgba(242, 200, 118, 0.55)',
                  }}
                >
                  {floatBanner.text}
                </div>
              )}
            </div>

            {/* Bottom 3-slot Tray Dock */}
            <div className="w-full max-w-[446px] shrink-0">
              <TrayView
                tray={tray}
                selectedSlot={selectedSlot}
                draggingSlot={draggingSlot}
                hintSlot={hintMove?.trayIndex ?? null}
                unplayableSlots={unplayableSlots}
                onSelectSlot={handleSelectTraySlot}
                onStartDrag={handleStartDrag}
              />
            </div>
          </div>
        </main>
      )}

      {/* Floating dragged piece under pointer */}
      {draggingSlot !== null && dragPos && tray[draggingSlot] && (
        <div
          className="fixed z-50 pointer-events-none opacity-92 drop-shadow-[0_14px_24px_rgba(0,0,0,0.7)]"
          style={{
            left: dragPos.x,
            top: dragPos.y - 16,
            transform: 'translate(-50%, -50%) scale(1.08)',
          }}
        >
          <PieceMiniPreview piece={tray[draggingSlot]!} cellSize={44} />
        </div>
      )}

      {/* Modals */}
      {gameState === 'paused' && !showRules && (
        <PauseModal
          muted={muted}
          isFullscreen={isFullscreen}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onResume={() => setGameState('playing')}
          onRestart={() => startLevel(level, false)}
          onToTitle={() => {
            clearPendingTimers();
            setGameState('title');
          }}
          onShowRules={() => setShowRules(true)}
        />
      )}

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}

      {gameState === 'victory' && frozenSummary && (
        <VictoryModal
          level={frozenSummary.level}
          chapter={frozenSummary.chapter}
          score={frozenSummary.score}
          bestScore={frozenSummary.bestScore}
          linesCleared={frozenSummary.linesCleared}
          sealsBroken={frozenSummary.sealsBroken}
          onNextLevel={() => startLevel(frozenSummary.level + 1, true)}
          onToTitle={() => setGameState('title')}
        />
      )}

      {gameState === 'gameover' && frozenSummary && (
        <GameOverModal
          level={frozenSummary.level}
          chapter={frozenSummary.chapter}
          progress={frozenSummary.progress}
          score={frozenSummary.score}
          bestScore={frozenSummary.bestScore}
          onRetry={() => startLevel(frozenSummary.level, false)}
          onToTitle={() => setGameState('title')}
        />
      )}
    </div>
  );
}
