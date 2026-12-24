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
  findNearestValidAnchor,
  generateFairTray,
  getInitialLevelTray,
  getPreviewClearedLines,
  getValidPlacements,
  hasAnyValidMove,
  placePieceAndResolve,
  shatterCrowdedLines,
} from './game/rules';
import { audioEngine } from './game/audio';
import { HAPTICS, triggerHaptic } from './game/haptics';
import { UI_SPRITES } from './game/sprites';
import { AmbientCanvas, type AmbientCanvasHandle } from './components/AmbientCanvas';
import { BoardView } from './components/BoardView';
import { PieceMiniPreview, TrayView } from './components/TrayView';
import { CornerBranches, TitleEmblem } from './components/TitleEmblem';
import { FullscreenIcon, LifePawIcon, SoundIcon } from './components/HudIcons';
import { GameOverModal, PauseModal, RulesModal, VictoryModal } from './components/GameModals';

const STORAGE_BEST_SCORE = 'tenilap_best_score_v1';
const STORAGE_MAX_LEVEL = 'tenilap_max_level_v1';
const STORAGE_MUTED = 'tenilap_muted_v1';
const STORAGE_AUTOSAVE = 'tenilap_autosave_v1';
const TOUCH_DRAG_LIFT_PX = 88;

interface FloatBanner {
  id: number;
  text: string;
  tone: 'gold' | 'crimson' | 'emerald';
}

interface FrozenSummary {
  level: number;
  chapter: string;
  score: number;
  keptScore: number;
  bestScore: number;
  progress: number;
  linesCleared: number;
  sealsBroken: number;
}

interface SavedRun {
  level: number;
  totalScore: number;
  levelStartScore: number;
  levelStartLines: number;
  levelStartSeals: number;
  levelScore: number;
  lives: number;
  comboStreak: number;
  linesClearedTotal: number;
  sealsBrokenTotal: number;
  board: (BoardCell | null)[][];
  seals: Record<string, SealCell>;
  tray: (TrayPiece | null)[];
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

function readBoolStorage(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

function writeBoolStorage(key: string, value: boolean): void {
  try {
    window.localStorage.setItem(key, value ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

function readSavedRun(): SavedRun | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_AUTOSAVE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedRun>;
    if (
      !parsed ||
      typeof parsed.level !== 'number' ||
      parsed.level < 1 ||
      !Array.isArray(parsed.board) ||
      parsed.board.length !== BOARD_SIZE ||
      !Array.isArray(parsed.tray) ||
      parsed.tray.length !== 3 ||
      typeof parsed.lives !== 'number' ||
      parsed.lives < 1
    ) {
      return null;
    }
    return {
      level: parsed.level,
      totalScore: Number(parsed.totalScore) || 0,
      levelStartScore: Number(parsed.levelStartScore) || 0,
      levelStartLines: Number(parsed.levelStartLines) || 0,
      levelStartSeals: Number(parsed.levelStartSeals) || 0,
      levelScore: Number(parsed.levelScore) || 0,
      lives: parsed.lives,
      comboStreak: Number(parsed.comboStreak) || 0,
      linesClearedTotal: Number(parsed.linesClearedTotal) || 0,
      sealsBrokenTotal: Number(parsed.sealsBrokenTotal) || 0,
      board: parsed.board,
      seals: parsed.seals ?? {},
      tray: parsed.tray,
    };
  } catch {
    return null;
  }
}

function writeSavedRun(run: SavedRun): void {
  try {
    window.localStorage.setItem(STORAGE_AUTOSAVE, JSON.stringify(run));
  } catch {
    // Ignore storage quota errors
  }
}

function clearSavedRun(): void {
  try {
    window.localStorage.removeItem(STORAGE_AUTOSAVE);
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const initialLevelConfig = useMemo(() => getLevelConfig(1), []);
  const initialTitleBoard = useMemo(() => buildLevelState(initialLevelConfig), [initialLevelConfig]);
  const initialMuted = useMemo(() => {
    const m = readBoolStorage(STORAGE_MUTED, false);
    audioEngine.setMuted(m);
    return m;
  }, []);

  const [gameState, setGameState] = useState<GameState>('title');
  const [showRules, setShowRules] = useState(false);
  const [muted, setMuted] = useState(initialMuted);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [savedRun, setSavedRun] = useState<SavedRun | null>(() => readSavedRun());

  const [level, setLevel] = useState(1);
  const [totalScore, setTotalScore] = useState(0);
  const [levelStartScore, setLevelStartScore] = useState(0);
  const [levelStartLines, setLevelStartLines] = useState(0);
  const [levelStartSeals, setLevelStartSeals] = useState(0);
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
  const [dragPos, setDragPos] = useState<{ x: number; y: number; liftY: number } | null>(null);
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
  const dragStartRef = useRef<{
    slot: number;
    x: number;
    y: number;
    liftY: number;
    moved: boolean;
  } | null>(null);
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
    (
      targetLevel: number,
      mode: 'fresh' | 'next' | 'retry' = 'fresh'
    ) => {
      clearPendingTimers();
      resolvingRef.current = false;
      const cfg = getLevelConfig(targetLevel);
      const { board: nextBoard, seals: nextSeals } = buildLevelState(cfg);
      const nextTray = getInitialLevelTray(targetLevel, nextBoard);

      setLevel(cfg.level);
      if (mode === 'fresh') {
        setTotalScore(0);
        setLevelStartScore(0);
        setLinesClearedTotal(0);
        setLevelStartLines(0);
        setSealsBrokenTotal(0);
        setLevelStartSeals(0);
      } else if (mode === 'next') {
        setLevelStartScore(totalScore);
        setLevelStartLines(linesClearedTotal);
        setLevelStartSeals(sealsBrokenTotal);
      } else {
        // Retry preserves points & progress from previously completed levels
        setTotalScore(levelStartScore);
        setLinesClearedTotal(levelStartLines);
        setSealsBrokenTotal(levelStartSeals);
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
    [
      clearPendingTimers,
      highestLevel,
      totalScore,
      linesClearedTotal,
      sealsBrokenTotal,
      levelStartScore,
      levelStartLines,
      levelStartSeals,
    ]
  );

  const handleContinueSaved = useCallback(() => {
    if (!savedRun) return;
    clearPendingTimers();
    resolvingRef.current = false;
    setLevel(savedRun.level);
    setTotalScore(savedRun.totalScore);
    setLevelStartScore(savedRun.levelStartScore);
    setLevelStartLines(savedRun.levelStartLines);
    setLevelStartSeals(savedRun.levelStartSeals);
    setLevelScore(savedRun.levelScore);
    setLives(savedRun.lives);
    setComboStreak(savedRun.comboStreak);
    setLinesClearedTotal(savedRun.linesClearedTotal);
    setSealsBrokenTotal(savedRun.sealsBrokenTotal);
    setBoard(savedRun.board);
    setSeals(savedRun.seals);
    setTray(savedRun.tray);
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
  }, [savedRun, clearPendingTimers]);

  // Autosave active game progress so closing the tab never loses the run
  useEffect(() => {
    if (gameState !== 'playing' && gameState !== 'paused') return;
    const snapshot: SavedRun = {
      level,
      totalScore,
      levelStartScore,
      levelStartLines,
      levelStartSeals,
      levelScore,
      lives,
      comboStreak,
      linesClearedTotal,
      sealsBrokenTotal,
      board,
      seals,
      tray,
    };
    writeSavedRun(snapshot);
    setSavedRun(snapshot);
  }, [
    gameState,
    level,
    totalScore,
    levelStartScore,
    levelStartLines,
    levelStartSeals,
    levelScore,
    lives,
    comboStreak,
    linesClearedTotal,
    sealsBrokenTotal,
    board,
    seals,
    tray,
  ]);

  // Support ?autostart=1 to jump directly into active gameplay
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startLevel(1, 'fresh');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = audioEngine.toggleMute();
    setMuted(next);
    writeBoolStorage(STORAGE_MUTED, next);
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
    (
      clientX: number,
      clientY: number,
      piece: TrayPiece,
      liftY = 0
    ): { row: number; col: number } | null => {
      const outer = boardRef.current;
      if (!outer) return null;
      const grid = (outer.querySelector('[data-board-grid="true"]') as HTMLElement | null) ?? outer;
      const rect = grid.getBoundingClientRect();
      const targetX = clientX;
      const targetY = clientY - liftY;
      // Generous hit margin while dragging so edge drops snap smoothly
      const pad = 34;
      if (
        targetX < rect.left - pad ||
        targetX > rect.right + pad ||
        targetY < rect.top - pad ||
        targetY > rect.bottom + pad
      ) {
        return null;
      }
      const cellW = rect.width / BOARD_SIZE;
      const cellH = rect.height / BOARD_SIZE;
      const centerCol = (targetX - rect.left) / cellW - 0.5;
      const centerRow = (targetY - rect.top) / cellH - 0.5;
      const idealCol = centerCol - (piece.cols - 1) / 2;
      const idealRow = centerRow - (piece.rows - 1) / 2;

      // Magnetically snap to the nearest valid free slot within 1.45 cells
      const snapped = findNearestValidAnchor(board, piece, idealRow, idealCol, 1.45);
      if (snapped) return snapped;

      return {
        row: Math.max(0, Math.min(BOARD_SIZE - 1, Math.round(idealRow))),
        col: Math.max(0, Math.min(BOARD_SIZE - 1, Math.round(idealCol))),
      };
    },
    [board]
  );

  const attemptPlacePiece = useCallback(
    (slotIdx: number, anchorRow: number, anchorCol: number) => {
      if (gameState !== 'playing' || resolvingRef.current) return;
      const piece = tray[slotIdx];
      if (!piece) return;

      if (!canPlacePiece(board, piece, anchorRow, anchorCol)) {
        audioEngine.playInvalid();
        triggerHaptic(HAPTICS.invalid);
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

      // Visual & haptic feedback on placement
      audioEngine.playPlace(res.placedCellsCount);
      triggerHaptic(HAPTICS.place);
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
          triggerHaptic(HAPTICS.victory);
          // Persist checkpoint for the next level right away
          const nextCfg = getLevelConfig(levelConfig.level + 1);
          const nextBuilt = buildLevelState(nextCfg);
          const nextCheckpoint: SavedRun = {
            level: nextCfg.level,
            totalScore: nextTotalScore,
            levelStartScore: nextTotalScore,
            levelStartLines: nextLinesTotal,
            levelStartSeals: nextSealsTotal,
            levelScore: 0,
            lives: nextCfg.startingLives,
            comboStreak: 0,
            linesClearedTotal: nextLinesTotal,
            sealsBrokenTotal: nextSealsTotal,
            board: nextBuilt.board,
            seals: nextBuilt.seals,
            tray: getInitialLevelTray(nextCfg.level, nextBuilt.board),
          };
          writeSavedRun(nextCheckpoint);
          setSavedRun(nextCheckpoint);

          setFrozenSummary({
            level: levelConfig.level,
            chapter: levelConfig.chapter,
            score: nextTotalScore,
            keptScore: levelStartScore,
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
            triggerHaptic(HAPTICS.lifeShatter);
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

          // Out of lives -> Game Over (keep points earned for completed levels!)
          setLives(0);
          audioEngine.playGameOver();
          triggerHaptic(HAPTICS.gameOver);
          const freshRetry = buildLevelState(levelConfig);
          const retryCheckpoint: SavedRun = {
            level: levelConfig.level,
            totalScore: levelStartScore,
            levelStartScore,
            levelStartLines,
            levelStartSeals,
            levelScore: 0,
            lives: levelConfig.startingLives,
            comboStreak: 0,
            linesClearedTotal: levelStartLines,
            sealsBrokenTotal: levelStartSeals,
            board: freshRetry.board,
            seals: freshRetry.seals,
            tray: getInitialLevelTray(levelConfig.level, freshRetry.board),
          };
          writeSavedRun(retryCheckpoint);
          setSavedRun(retryCheckpoint);

          setFrozenSummary({
            level: levelConfig.level,
            chapter: levelConfig.chapter,
            score: nextTotalScore,
            keptScore: levelStartScore,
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
          triggerHaptic(HAPTICS.sealBreak);
          setBrokenSealKeys(new Set(res.brokenSeals.map((s) => cellKey(s.r, s.c))));
          scheduleTimer(() => setBrokenSealKeys(new Set()), 360);
        } else {
          triggerHaptic(HAPTICS.clear);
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

        const formattedCombo = String(res.comboMultiplier).replace('.', ',');
        if (res.brokenSeals.length > 0) {
          pushBanner(`Печать снята! +${res.scoreGain}`, 'gold');
        } else if (res.linesCleared >= 2) {
          pushBanner(`Двойной разряд! +${res.scoreGain}`, 'gold');
        } else if (res.comboMultiplier > 1) {
          pushBanner(`Комбо ×${formattedCombo}! +${res.scoreGain}`, 'emerald');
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
      levelStartScore,
      levelStartLines,
      levelStartSeals,
      levelScore,
      linesClearedTotal,
      sealsBrokenTotal,
      levelConfig,
      lives,
      pushBanner,
      scheduleTimer,
    ]
  );

  // Global pointer drag handlers with touch lift offset and magnetic snapping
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
        triggerHaptic(HAPTICS.pick);
      }
      if (start.moved) {
        const piece = tray[start.slot];
        setDragPos({ x: e.clientX, y: e.clientY, liftY: start.liftY });
        if (piece) {
          setHoverAnchor(screenToBoardAnchor(e.clientX, e.clientY, piece, start.liftY));
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const start = dragStartRef.current;
      dragStartRef.current = null;
      if (!start) return;

      if (start.moved) {
        const piece = tray[start.slot];
        const anchor = piece
          ? screenToBoardAnchor(e.clientX, e.clientY, piece, start.liftY)
          : null;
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

  // Global keyboard shortcuts (never intercept Ctrl/Cmd/Alt browser shortcuts!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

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
          if (savedRun) {
            handleContinueSaved();
          } else {
            startLevel(1, 'fresh');
          }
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
          startLevel(level, 'retry');
        }
        return;
      }

      if (gameState === 'victory') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startLevel(level + 1, 'next');
        }
        return;
      }

      if (gameState === 'gameover') {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          startLevel(level, 'retry');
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
    savedRun,
    handleContinueSaved,
    handleToggleMute,
    handleToggleFullscreen,
    handleTriggerHint,
    attemptPlacePiece,
  ]);

  const handleSelectTraySlot = useCallback(
    (idx: number) => {
      if (gameState !== 'playing' || !tray[idx]) return;
      audioEngine.playPick();
      triggerHaptic(HAPTICS.pick);
      setSelectedSlot((curr) => (curr === idx ? null : idx));
    },
    [gameState, tray]
  );

  const handleStartDrag = useCallback(
    (slotIdx: number, e: ReactPointerEvent<HTMLButtonElement>) => {
      if (gameState !== 'playing' || !tray[slotIdx]) return;
      const liftY = e.pointerType === 'touch' ? TOUCH_DRAG_LIFT_PX : 14;
      dragStartRef.current = {
        slot: slotIdx,
        x: e.clientX,
        y: e.clientY,
        liftY,
        moved: false,
      };
    },
    [gameState, tray]
  );

  const resolveTapAnchor = useCallback(
    (row: number, col: number, piece: TrayPiece): { row: number; col: number } | null => {
      const idealRow = row - (piece.rows - 1) / 2;
      const idealCol = col - (piece.cols - 1) / 2;
      // Prefer centered placement; fall back to exact cell as top-left or nearest free neighbor
      const centered = findNearestValidAnchor(board, piece, idealRow, idealCol, 1.35);
      if (centered) return centered;
      if (canPlacePiece(board, piece, row, col)) return { row, col };
      return null;
    },
    [board]
  );

  const handleBoardCellClick = useCallback(
    (row: number, col: number) => {
      if (gameState !== 'playing' || selectedSlot === null) return;
      const piece = tray[selectedSlot];
      if (!piece) return;
      const anchor = resolveTapAnchor(row, col, piece);
      if (anchor) {
        attemptPlacePiece(selectedSlot, anchor.row, anchor.col);
      } else {
        audioEngine.playInvalid();
        triggerHaptic(HAPTICS.invalid);
        setShaking(true);
        scheduleTimer(() => setShaking(false), 240);
      }
    },
    [gameState, selectedSlot, tray, resolveTapAnchor, attemptPlacePiece, scheduleTimer]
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

              <div className="mt-4 flex flex-col items-stretch gap-2.5 w-full max-w-[300px] lg:max-w-[340px]">
                {savedRun && (
                  <button
                    type="button"
                    data-start="true"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleContinueSaved();
                    }}
                    className="w-full py-3.5 px-6 rounded-xl font-semibold text-lg tracking-wide text-[#fff5e2] transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                    style={{
                      background: '#a65a24',
                      boxShadow:
                        '0 10px 26px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,222,168,0.42), 0 0 0 1px rgba(226,176,106,0.45)',
                    }}
                  >
                    <span>Продолжить</span>
                    <span className="text-sm font-medium text-[#f2dbb0]/90 tabular-nums">
                      · Ур. {savedRun.level}
                    </span>
                  </button>
                )}

                <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full">
                  <button
                    type="button"
                    data-start={!savedRun ? 'true' : undefined}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      clearSavedRun();
                      setSavedRun(null);
                      startLevel(1, 'fresh');
                    }}
                    className={`w-full sm:flex-1 py-3 px-6 rounded-xl font-semibold tracking-wide transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] cursor-pointer ${
                      savedRun
                        ? 'text-base text-[#f0dfc2] bg-[#241f1a] hover:bg-[#2f2822]'
                        : 'text-lg text-[#fff5e2]'
                    }`}
                    style={
                      savedRun
                        ? {
                            boxShadow:
                              'inset 0 1px 0 rgba(255,232,190,0.16), 0 0 0 1px rgba(180,142,88,0.36)',
                          }
                        : {
                            background: '#a65a24',
                            boxShadow:
                              '0 10px 26px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,222,168,0.42), 0 0 0 1px rgba(226,176,106,0.45)',
                          }
                    }
                  >
                    {savedRun ? 'Новая игра' : 'Играть'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRules(true)}
                    className="w-full sm:w-auto py-3 px-5 rounded-xl font-medium text-base text-[#dcccb2] bg-[#1a1d26] hover:bg-[#242834] transition-colors cursor-pointer"
                    style={{
                      boxShadow: 'inset 0 1px 0 rgba(255,240,210,0.12), 0 0 0 1px rgba(164,132,88,0.28)',
                    }}
                  >
                    Правила
                  </button>
                </div>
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
        <main className="relative z-10 w-full max-w-[560px] sm:max-w-[620px] h-full flex flex-col items-center justify-between px-2 min-[400px]:px-1.5 sm:px-5 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-[max(0.15rem,env(safe-area-inset-top))] [@media(max-height:520px)_and_(min-width:560px)]:max-w-[920px] [@media(max-height:520px)_and_(min-width:560px)]:justify-center [@media(max-height:520px)_and_(min-width:560px)]:px-4 [@media(max-height:520px)_and_(min-width:560px)]:py-2">
          {/* Top HUD: Score wood plaque (left) · Hanging Level shield (center) · Lives capsule & iron buttons (right) */}
          <header className="w-full px-0.5 min-[400px]:px-1 sm:px-0 flex items-start justify-between gap-1 min-[400px]:gap-1.5 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-2 shrink-0 [@media(max-height:520px)_and_(min-width:560px)]:hidden">
            {/* Score wooden banner */}
            <div className="pt-2 [@media(max-height:740px)]:pt-1 sm:pt-2.5 sm:justify-self-start shrink-0">
              <div className="relative w-[106px] min-[400px]:w-[116px] sm:w-[144px] h-[36px] min-[400px]:h-[42px] sm:h-[44px] flex flex-col items-center justify-center px-2.5 sm:px-3">
                <img
                  src={UI_SPRITES.plaqueScore}
                  alt=""
                  draggable={false}
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.72)]"
                />
                <span className="relative z-10 text-[9px] min-[400px]:text-[10px] font-semibold text-[#cbb48c] leading-none tracking-wide">
                  Счёт
                </span>
                <span
                  data-testid="score-value"
                  className="relative z-10 font-display text-lg min-[400px]:text-xl font-bold text-[#f4e4c4] tabular-nums leading-none mt-0.5"
                  style={{ textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}
                >
                  {totalScore}
                </span>
              </div>
            </div>

            {/* Center hanging Level shield banner */}
            <div className="relative w-[80px] min-[400px]:w-[92px] sm:w-[96px] h-[58px] min-[400px]:h-[68px] [@media(max-height:740px)]:h-[58px] sm:h-[70px] flex flex-col items-center justify-center pb-1.5 sm:justify-self-center shrink-0">
              <img
                src={UI_SPRITES.plaqueLevel}
                alt=""
                draggable={false}
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.78)]"
              />
              <span className="relative z-10 text-[9px] min-[400px]:text-[11px] font-semibold text-[#dec08c] leading-none">
                Уровень
              </span>
              <span
                data-testid="level-value"
                className="relative z-10 font-display text-xl min-[400px]:text-[26px] [@media(max-height:740px)]:text-xl font-bold text-[#fff2d6] tabular-nums leading-none mt-0.5"
                style={{ textShadow: '0 2px 5px rgba(0,0,0,0.92)' }}
              >
                {levelConfig.level}
              </span>
            </div>

            {/* Right lives capsule + real circular iron buttons */}
            <div className="pt-2 [@media(max-height:740px)]:pt-1 sm:pt-2.5 flex items-center gap-1 sm:gap-1 sm:justify-self-end shrink-0">
              <div
                className="relative w-[74px] min-[400px]:w-[82px] sm:w-[82px] h-[32px] min-[400px]:h-[38px] sm:h-[36px] flex items-center justify-center gap-0.5 px-1.5 sm:px-2"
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
                className="relative w-8 h-8 min-[400px]:w-[38px] min-[400px]:h-[38px] sm:w-9 sm:h-9 rounded-full hover:scale-105 active:scale-95 transition-transform flex items-center justify-center cursor-pointer"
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
                className="relative w-8 h-8 min-[400px]:w-[38px] min-[400px]:h-[38px] sm:w-9 sm:h-9 rounded-full hover:scale-105 active:scale-95 transition-transform flex items-center justify-center cursor-pointer"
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

          {/* Center body: vertical stack on portrait/desktop, 2-column side-by-side on landscape phones */}
          <div className="w-full flex-1 flex flex-col [@media(max-height:520px)_and_(min-width:560px)]:grid [@media(max-height:520px)_and_(min-width:560px)]:grid-cols-[auto_minmax(0,390px)] items-center justify-center gap-2 [@media(max-height:740px)]:gap-1.5 min-[400px]:gap-3 [@media(min-height:860px)]:gap-5 [@media(max-height:520px)_and_(min-width:560px)]:gap-5 min-h-0">
            {/* Progress & Chapter banner (portrait/desktop above board; hidden in landscape row where it sits in right panel) */}
            <section className="w-full flex flex-col items-center shrink-0 [@media(max-height:520px)_and_(min-width:560px)]:hidden">
              <div
                className="relative w-full max-w-[330px] min-[400px]:max-w-[386px] sm:max-w-[396px] aspect-[288/38] [@media(max-height:740px)]:h-[38px] [@media(max-height:740px)]:w-[320px] flex items-center justify-center"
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
                  className="relative z-20 text-[10px] min-[400px]:text-[11px] font-bold text-[#fff5e0] tabular-nums leading-none whitespace-nowrap"
                  style={{ textShadow: '0 1px 4px rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.85)' }}
                >
                  {levelScore} / {levelConfig.targetScore} · {progress}%
                </span>
              </div>

              {/* Carved wooden Chapter banner */}
              <div className="relative mt-1 [@media(max-height:740px)]:mt-0.5 w-full max-w-[300px] min-[400px]:max-w-[356px] sm:max-w-[364px] h-[44px] min-[400px]:h-[50px] [@media(max-height:740px)]:h-[38px] flex items-center justify-center px-6">
                <img
                  src={UI_SPRITES.plaqueChapter}
                  alt=""
                  draggable={false}
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.72)]"
                />
                <h1
                  className="relative z-10 font-display text-xl min-[400px]:text-[25px] [@media(max-height:740px)]:text-lg sm:text-2xl font-bold tracking-wide text-[#f0dec0] leading-none whitespace-nowrap"
                  style={{ textShadow: '0 2px 5px rgba(0,0,0,0.92)' }}
                >
                  {levelConfig.chapter}
                </h1>
              </div>
            </section>

            {/* 6x6 Interactive Board Container — fits S24 Ultra, laptops, and landscape phones */}
            <div className="relative w-full max-w-[min(100%,488px,52dvh)] [@media(min-height:521px)_and_(max-height:740px)]:max-w-[min(100%,440px,49dvh)] [@media(max-height:520px)_and_(min-width:560px)]:w-[min(44vw,88dvh)] [@media(max-height:520px)_and_(min-width:560px)]:max-w-[356px] flex items-center justify-center shrink-0">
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
                    setHoverAnchor(resolveTapAnchor(r, c, activePiece) ?? { row: r, col: c });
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

            {/* Tray column — stacked under board on portrait/laptop, right control dock on landscape phones */}
            <div className="w-full max-w-[min(100%,488px,calc(21dvh*299/93))] [@media(min-height:521px)_and_(max-height:740px)]:max-w-[min(100%,440px,calc(19dvh*299/93))] [@media(max-height:520px)_and_(min-width:560px)]:w-full [@media(max-height:520px)_and_(min-width:560px)]:max-w-[390px] [@media(max-height:520px)_and_(min-width:560px)]:flex [@media(max-height:520px)_and_(min-width:560px)]:flex-col [@media(max-height:520px)_and_(min-width:560px)]:gap-3 shrink-0">
              {/* Compact HUD header shown only on horizontal/landscape phones */}
              <div className="hidden [@media(max-height:520px)_and_(min-width:560px)]:flex flex-col gap-2 w-full">
                <div className="flex items-center justify-between gap-2">
                  <div className="relative w-[112px] h-[40px] flex flex-col items-center justify-center px-2">
                    <img
                      src={UI_SPRITES.plaqueScore}
                      alt=""
                      draggable={false}
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                    />
                    <span className="relative z-10 text-[9px] text-[#cbb48c] leading-none">Счёт</span>
                    <span className="relative z-10 font-display text-lg font-bold text-[#f4e4c4] tabular-nums leading-none mt-0.5">
                      {totalScore}
                    </span>
                  </div>
                  <div className="relative w-[78px] h-[52px] flex flex-col items-center justify-center pb-1">
                    <img
                      src={UI_SPRITES.plaqueLevel}
                      alt=""
                      draggable={false}
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                    />
                    <span className="relative z-10 text-[9px] text-[#dec08c] leading-none">Ур.</span>
                    <span className="relative z-10 font-display text-xl font-bold text-[#fff2d6] tabular-nums leading-none">
                      {levelConfig.level}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="relative w-[72px] h-[32px] flex items-center justify-center gap-0.5 px-1.5">
                      <img
                        src={UI_SPRITES.livesCapsule}
                        alt=""
                        draggable={false}
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                      />
                      <div className="relative z-10 flex items-center gap-0.5">
                        {[0, 1, 2].map((i) => (
                          <LifePawIcon key={i} filled={i < lives} className="w-3.5 h-3.5" />
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => handleTriggerHint()}
                      aria-label="Подсказка (H)"
                      className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                    >
                      <img src={UI_SPRITES.btnHint} alt="" draggable={false} className="w-full h-full object-contain" />
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setGameState('paused')}
                      aria-label="Настройки и пауза (P)"
                      className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                    >
                      <img src={UI_SPRITES.btnSettings} alt="" draggable={false} className="w-full h-full object-contain" />
                    </button>
                  </div>
                </div>

                <div className="relative w-full h-[34px] flex items-center justify-center">
                  <img
                    src={UI_SPRITES.progressFrame}
                    alt=""
                    draggable={false}
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
                  />
                  <div className="absolute left-[11.2%] right-[11.2%] top-[33%] bottom-[33%] rounded-full overflow-hidden z-10 pointer-events-none">
                    <div
                      className="h-full w-full transition-transform duration-300 ease-out origin-left rounded-full"
                      style={{
                        transform: `scaleX(${progress / 100})`,
                        background: 'linear-gradient(180deg, #f2ca70 0%, #c88c34 55%, #8c541c 100%)',
                      }}
                    />
                  </div>
                  <span className="relative z-20 text-[10px] font-bold text-[#fff5e0] tabular-nums">
                    {levelScore} / {levelConfig.targetScore} · {progress}%
                  </span>
                </div>
              </div>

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

      {/* Floating dragged piece lifted above finger on touch */}
      {draggingSlot !== null && dragPos && tray[draggingSlot] && (
        <div
          className="fixed z-50 pointer-events-none opacity-92 drop-shadow-[0_14px_24px_rgba(0,0,0,0.7)]"
          style={{
            left: dragPos.x,
            top: dragPos.y - dragPos.liftY,
            transform: 'translate(-50%, -50%) scale(1.08)',
          }}
        >
          <PieceMiniPreview
            piece={tray[draggingSlot]!}
            cellSize={typeof window !== 'undefined' && window.innerWidth >= 400 ? 52 : 46}
          />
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
          onRestart={() => startLevel(level, 'retry')}
          onToTitle={() => {
            clearPendingTimers();
            setGameState('title');
          }}
          onShowRules={() => setShowRules(true)}
        />
      )}

      {showRules && (
        <RulesModal
          level={gameState === 'title' ? savedRun?.level ?? 1 : levelConfig.level}
          targetScore={
            gameState === 'title'
              ? getLevelConfig(savedRun?.level ?? 1).targetScore
              : levelConfig.targetScore
          }
          onClose={() => setShowRules(false)}
        />
      )}

      {gameState === 'victory' && frozenSummary && (
        <VictoryModal
          level={frozenSummary.level}
          chapter={frozenSummary.chapter}
          score={frozenSummary.score}
          bestScore={frozenSummary.bestScore}
          linesCleared={frozenSummary.linesCleared}
          sealsBroken={frozenSummary.sealsBroken}
          onNextLevel={() => startLevel(frozenSummary.level + 1, 'next')}
          onToTitle={() => setGameState('title')}
        />
      )}

      {gameState === 'gameover' && frozenSummary && (
        <GameOverModal
          level={frozenSummary.level}
          chapter={frozenSummary.chapter}
          progress={frozenSummary.progress}
          score={frozenSummary.score}
          keptScore={frozenSummary.keptScore}
          bestScore={frozenSummary.bestScore}
          onRetry={() => startLevel(frozenSummary.level, 'retry')}
          onToTitle={() => setGameState('title')}
        />
      )}
    </div>
  );
}
