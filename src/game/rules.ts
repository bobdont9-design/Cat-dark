import {
  ALL_CAT_COLORS,
  BOARD_SIZE,
  type BoardCell,
  type HintMove,
  type LevelConfig,
  type MoveResult,
  type PieceEdges,
  type SealCell,
  type TrayPiece,
} from './types';
import { COLOR_FACE_MAP, makePieceFromShape, SHAPE_LIBRARY, TRAY_SHAPE_IDS } from './shapes';

export function cellKey(r: number, c: number): string {
  return `${r},${c}`;
}

export function createEmptyBoard(): (BoardCell | null)[][] {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
}

export function cloneBoard(board: (BoardCell | null)[][]): (BoardCell | null)[][] {
  return board.map((row) =>
    row.map((cell) => (cell ? { ...cell, edges: { ...cell.edges } } : null))
  );
}

export function cloneSeals(seals: Record<string, SealCell>): Record<string, SealCell> {
  const out: Record<string, SealCell> = {};
  for (const [k, v] of Object.entries(seals)) {
    out[k] = { ...v };
  }
  return out;
}

export function computeEdgesForPiece(
  cells: Array<{ dr: number; dc: number }>
): Map<string, PieceEdges> {
  const set = new Set(cells.map((c) => cellKey(c.dr, c.dc)));
  const map = new Map<string, PieceEdges>();
  for (const c of cells) {
    map.set(cellKey(c.dr, c.dc), {
      top: set.has(cellKey(c.dr - 1, c.dc)),
      right: set.has(cellKey(c.dr, c.dc + 1)),
      bottom: set.has(cellKey(c.dr + 1, c.dc)),
      left: set.has(cellKey(c.dr, c.dc - 1)),
    });
  }
  return map;
}

export function refreshBoardEdges(board: (BoardCell | null)[][]): void {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      cell.edges = {
        top: r > 0 && board[r - 1][c]?.pieceId === cell.pieceId,
        right: c < BOARD_SIZE - 1 && board[r][c + 1]?.pieceId === cell.pieceId,
        bottom: r < BOARD_SIZE - 1 && board[r + 1][c]?.pieceId === cell.pieceId,
        left: c > 0 && board[r][c - 1]?.pieceId === cell.pieceId,
      };
    }
  }
}

export function buildLevelState(config: LevelConfig): {
  board: (BoardCell | null)[][];
  seals: Record<string, SealCell>;
} {
  const board = createEmptyBoard();
  const seals: Record<string, SealCell> = {};

  for (let i = 0; i < config.presetBlocks.length; i++) {
    const preset = config.presetBlocks[i];
    const piece = makePieceFromShape(
      preset.shapeId,
      preset.color,
      preset.badgeNumber,
      preset.faceVariant,
      `preset_${config.level}_${i}`
    );
    const edgesMap = computeEdgesForPiece(piece.cells);
    for (const sc of piece.cells) {
      const r = preset.row + sc.dr;
      const c = preset.col + sc.dc;
      if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
        board[r][c] = {
          pieceId: piece.id,
          color: piece.color,
          motif: sc.motif,
          faceVariant: piece.faceVariant,
          badgeNumber: piece.badgeNumber,
          stripesDir: sc.stripesDir,
          edges: edgesMap.get(cellKey(sc.dr, sc.dc)) ?? {
            top: false,
            right: false,
            bottom: false,
            left: false,
          },
        };
      }
    }
  }

  for (const s of config.seals) {
    if (s.row >= 0 && s.row < BOARD_SIZE && s.col >= 0 && s.col < BOARD_SIZE) {
      seals[cellKey(s.row, s.col)] = {
        remaining: s.charges,
        total: s.charges,
        runeIndex: s.runeIndex,
      };
    }
  }

  return { board, seals };
}

export function canPlacePiece(
  board: (BoardCell | null)[][],
  piece: TrayPiece,
  anchorRow: number,
  anchorCol: number
): boolean {
  for (const sc of piece.cells) {
    const r = anchorRow + sc.dr;
    const c = anchorCol + sc.dc;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) {
      return false;
    }
    if (board[r][c] !== null) {
      return false;
    }
  }
  return true;
}

/**
 * Finds the nearest valid anchor to a continuous ideal anchor (row, col),
 * used for touch drag magnetic snapping and centered tap-to-place accuracy.
 */
export function findNearestValidAnchor(
  board: (BoardCell | null)[][],
  piece: TrayPiece,
  idealRow: number,
  idealCol: number,
  maxDist = 1.45
): { row: number; col: number } | null {
  const roundedRow = Math.round(idealRow);
  const roundedCol = Math.round(idealCol);
  if (canPlacePiece(board, piece, roundedRow, roundedCol)) {
    return { row: roundedRow, col: roundedCol };
  }

  let best: { row: number; col: number } | null = null;
  let bestDist = maxDist;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!canPlacePiece(board, piece, r, c)) continue;
      const dist = Math.hypot(r - idealRow, c - idealCol);
      if (dist <= bestDist) {
        bestDist = dist;
        best = { row: r, col: c };
      }
    }
  }
  return best;
}

export function getPreviewClearedLines(
  board: (BoardCell | null)[][],
  piece: TrayPiece,
  anchorRow: number,
  anchorCol: number
): { rows: number[]; cols: number[] } {
  if (!canPlacePiece(board, piece, anchorRow, anchorCol)) {
    return { rows: [], cols: [] };
  }
  const placing = new Set(piece.cells.map((sc) => cellKey(anchorRow + sc.dr, anchorCol + sc.dc)));
  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let full = true;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === null && !placing.has(cellKey(r, c))) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (board[r][c] === null && !placing.has(cellKey(r, c))) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return { rows, cols };
}

export function placePieceAndResolve(
  board: (BoardCell | null)[][],
  seals: Record<string, SealCell>,
  piece: TrayPiece,
  anchorRow: number,
  anchorCol: number,
  comboStreak = 0
): MoveResult {
  if (!canPlacePiece(board, piece, anchorRow, anchorCol)) {
    throw new Error(`Invalid placement for ${piece.id} at (${anchorRow}, ${anchorCol})`);
  }

  const nextBoard = cloneBoard(board);
  const nextSeals = cloneSeals(seals);
  const edgesMap = computeEdgesForPiece(piece.cells);
  const primedSeals: Array<{ r: number; c: number }> = [];

  for (const sc of piece.cells) {
    const r = anchorRow + sc.dr;
    const c = anchorCol + sc.dc;
    nextBoard[r][c] = {
      pieceId: piece.id,
      color: piece.color,
      motif: sc.motif,
      faceVariant: piece.faceVariant,
      badgeNumber: piece.badgeNumber,
      stripesDir: sc.stripesDir,
      edges: edgesMap.get(cellKey(sc.dr, sc.dc)) ?? {
        top: false,
        right: false,
        bottom: false,
        left: false,
      },
    };
    if (nextSeals[cellKey(r, c)]) {
      primedSeals.push({ r, c });
    }
  }

  const clearedRows: number[] = [];
  const clearedCols: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    if (nextBoard[r].every((cell) => cell !== null)) {
      clearedRows.push(r);
    }
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (nextBoard[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) {
      clearedCols.push(c);
    }
  }

  const clearedKeys = new Set<string>();
  for (const r of clearedRows) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      clearedKeys.add(cellKey(r, c));
    }
  }
  for (const c of clearedCols) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      clearedKeys.add(cellKey(r, c));
    }
  }

  const clearedCells: Array<{ r: number; c: number; color: BoardCell['color'] }> = [];
  const brokenSeals: Array<{ r: number; c: number }> = [];
  const crackedSeals: Array<{ r: number; c: number; remaining: number }> = [];

  for (const key of clearedKeys) {
    const [rStr, cStr] = key.split(',');
    const r = Number(rStr);
    const c = Number(cStr);
    const existing = nextBoard[r][c];
    if (existing) {
      clearedCells.push({ r, c, color: existing.color });
    }
    nextBoard[r][c] = null;

    const seal = nextSeals[key];
    if (seal) {
      seal.remaining -= 1;
      if (seal.remaining <= 0) {
        delete nextSeals[key];
        brokenSeals.push({ r, c });
      } else {
        crackedSeals.push({ r, c, remaining: seal.remaining });
      }
    }
  }

  if (clearedCells.length > 0) {
    refreshBoardEdges(nextBoard);
  }

  const linesCleared = clearedRows.length + clearedCols.length;
  const placementPoints = piece.cells.length * 15;
  const primedBonus = primedSeals.length * 20;

  let lineBonus = 0;
  let comboMultiplier = 1;
  if (linesCleared > 0) {
    comboMultiplier = 1 + Math.min(3, comboStreak) * 0.5;
    // Multi-line simultaneous clears feel awesome
    const baseLine = linesCleared === 1 ? 85 : linesCleared === 2 ? 210 : linesCleared * 130;
    lineBonus = Math.round(baseLine * comboMultiplier);
  }

  const sealBonus = crackedSeals.length * 40 + brokenSeals.length * 115;
  const scoreGain = placementPoints + primedBonus + lineBonus + sealBonus;

  return {
    board: nextBoard,
    seals: nextSeals,
    clearedRows,
    clearedCols,
    clearedCells,
    brokenSeals,
    crackedSeals,
    primedSeals,
    placedCellsCount: piece.cells.length,
    scoreGain,
    linesCleared,
    comboMultiplier,
  };
}

export function getValidPlacements(
  board: (BoardCell | null)[][],
  piece: TrayPiece
): Array<{ row: number; col: number }> {
  const results: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (canPlacePiece(board, piece, r, c)) {
        results.push({ row: r, col: c });
      }
    }
  }
  return results;
}

export function hasAnyValidMove(
  board: (BoardCell | null)[][],
  tray: (TrayPiece | null)[]
): boolean {
  for (const piece of tray) {
    if (!piece) continue;
    if (getValidPlacements(board, piece).length > 0) {
      return true;
    }
  }
  return false;
}

/**
 * Finds the highest-value legal move for the hint lamp.
 */
export function findBestHintMove(
  board: (BoardCell | null)[][],
  seals: Record<string, SealCell>,
  tray: (TrayPiece | null)[]
): HintMove | null {
  let best: HintMove | null = null;
  let bestRank = -Infinity;

  for (let i = 0; i < tray.length; i++) {
    const piece = tray[i];
    if (!piece) continue;
    const moves = getValidPlacements(board, piece);
    for (const move of moves) {
      const res = placePieceAndResolve(board, seals, piece, move.row, move.col, 0);
      // Prefer line clears, seal breaks, and keeping board open (near edges/matching filled rows)
      let fullnessBonus = 0;
      for (const sc of piece.cells) {
        const rr = move.row + sc.dr;
        const cc = move.col + sc.dc;
        const rowCount = board[rr].filter(Boolean).length;
        let colCount = 0;
        for (let k = 0; k < BOARD_SIZE; k++) {
          if (board[k][cc]) colCount++;
        }
        fullnessBonus += (rowCount + colCount) * 4;
      }

      const rank =
        res.linesCleared * 500 +
        res.brokenSeals.length * 320 +
        res.crackedSeals.length * 140 +
        res.primedSeals.length * 45 +
        fullnessBonus +
        res.scoreGain;

      if (rank > bestRank) {
        bestRank = rank;
        best = {
          trayIndex: i,
          row: move.row,
          col: move.col,
          linesCleared: res.linesCleared,
          scoreEstimate: res.scoreGain,
        };
      }
    }
  }

  return best;
}

/**
 * Emergency life-saving shatter: clears the fullest row and fullest column
 * so the player gets a dramatic second chance when losing a life.
 */
export function shatterCrowdedLines(
  board: (BoardCell | null)[][],
  seals: Record<string, SealCell>
): {
  board: (BoardCell | null)[][];
  seals: Record<string, SealCell>;
  shatteredRow: number;
  shatteredCol: number;
  clearedCells: Array<{ r: number; c: number; color: BoardCell['color'] }>;
} {
  const nextBoard = cloneBoard(board);
  const nextSeals = cloneSeals(seals);

  let bestRow = 0;
  let bestRowCount = -1;
  for (let r = 0; r < BOARD_SIZE; r++) {
    const count = nextBoard[r].filter(Boolean).length;
    if (count > bestRowCount) {
      bestRowCount = count;
      bestRow = r;
    }
  }

  let bestCol = 0;
  let bestColCount = -1;
  for (let c = 0; c < BOARD_SIZE; c++) {
    let count = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (nextBoard[r][c]) count++;
    }
    if (count > bestColCount) {
      bestColCount = count;
      bestCol = c;
    }
  }

  const seen = new Set<string>();
  const clearedCells: Array<{ r: number; c: number; color: BoardCell['color'] }> = [];

  for (let c = 0; c < BOARD_SIZE; c++) {
    const k = cellKey(bestRow, c);
    seen.add(k);
    const cell = nextBoard[bestRow][c];
    if (cell) clearedCells.push({ r: bestRow, c, color: cell.color });
    nextBoard[bestRow][c] = null;
    if (nextSeals[k]) {
      nextSeals[k].remaining -= 1;
      if (nextSeals[k].remaining <= 0) delete nextSeals[k];
    }
  }

  for (let r = 0; r < BOARD_SIZE; r++) {
    const k = cellKey(r, bestCol);
    if (seen.has(k)) continue;
    const cell = nextBoard[r][bestCol];
    if (cell) clearedCells.push({ r, c: bestCol, color: cell.color });
    nextBoard[r][bestCol] = null;
    if (nextSeals[k]) {
      nextSeals[k].remaining -= 1;
      if (nextSeals[k].remaining <= 0) delete nextSeals[k];
    }
  }

  refreshBoardEdges(nextBoard);

  return {
    board: nextBoard,
    seals: nextSeals,
    shatteredRow: bestRow,
    shatteredCol: bestCol,
    clearedCells,
  };
}

export function calculateLevelProgress(levelScore: number, targetScore: number): number {
  if (targetScore <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((levelScore / targetScore) * 100)));
}

function pickWeightedShape(rng: () => number, allowLarge: boolean): string {
  const candidates = TRAY_SHAPE_IDS.filter((id) => {
    const def = SHAPE_LIBRARY[id];
    if (!allowLarge && def.cells.length >= 4) return false;
    return true;
  });

  const totalWeight = candidates.reduce((acc, id) => acc + SHAPE_LIBRARY[id].weight, 0);
  let roll = rng() * totalWeight;
  for (const id of candidates) {
    roll -= SHAPE_LIBRARY[id].weight;
    if (roll <= 0) return id;
  }
  return candidates[0] ?? 'paw_1';
}

export function getInitialLevelTray(level: number, board: (BoardCell | null)[][]): TrayPiece[] {
  if (level === 1) {
    // Matches the charming bottom tray silhouette from the reference image!
    return [
      makePieceFromShape('bar_3_h', 'verdigris', undefined, 'owl'),
      makePieceFromShape('domino_h_flip', 'amber', undefined, 'lantern'),
      makePieceFromShape('paw_1', 'rose', undefined, 'stitched'),
    ];
  }
  return generateFairTray(board, Math.random, level);
}

/**
 * Generates 3 varied gothic cat polyomino pieces, guaranteeing that at least
 * one piece can be placed if the board has any empty square.
 */
export function generateFairTray(
  board: (BoardCell | null)[][],
  rng: () => number = Math.random,
  level = 1
): TrayPiece[] {
  const emptyCount = board.reduce(
    (sum, row) => sum + row.filter((cell) => cell === null).length,
    0
  );
  const allowLarge = emptyCount >= 12 && level >= 1;

  const pickedColors = new Set<string>();
  const pieces: TrayPiece[] = [];

  for (let i = 0; i < 3; i++) {
    const shapeId = pickWeightedShape(rng, allowLarge);
    const availableColors = ALL_CAT_COLORS.filter((c) => !pickedColors.has(c));
    const colorPool = availableColors.length > 0 ? availableColors : ALL_CAT_COLORS;
    const color = colorPool[Math.floor(rng() * colorPool.length)];
    pickedColors.add(color);

    const badgeNumber = SHAPE_LIBRARY[shapeId].cells.some((c) => c.motif === 'number')
      ? 2 + Math.floor(rng() * 8)
      : undefined;
    pieces.push(makePieceFromShape(shapeId, color, badgeNumber, COLOR_FACE_MAP[color]));
  }

  // Ensure fair playability if board has space
  if (emptyCount > 0 && !hasAnyValidMove(board, pieces)) {
    // Replace slot 2 with a small fitting piece (1-cell or 2-cell)
    const fallbackShapes = ['paw_1', 'tail_1', 'domino_h', 'domino_v'];
    for (const shapeId of fallbackShapes) {
      const candidate = makePieceFromShape(
        shapeId,
        ALL_CAT_COLORS[Math.floor(rng() * ALL_CAT_COLORS.length)],
        undefined
      );
      if (getValidPlacements(board, candidate).length > 0) {
        pieces[2] = candidate;
        break;
      }
    }
  }

  return pieces;
}
