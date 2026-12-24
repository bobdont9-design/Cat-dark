import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLevelState,
  calculateLevelProgress,
  canPlacePiece,
  cellKey,
  createEmptyBoard,
  findBestHintMove,
  generateFairTray,
  getPreviewClearedLines,
  hasAnyValidMove,
  placePieceAndResolve,
  shatterCrowdedLines,
} from './rules';
import { getLevelConfig } from './levels';
import { makePieceFromShape, SHAPE_LIBRARY } from './shapes';
import { BOARD_SIZE } from './types';

test('all handcrafted levels have in-bounds non-overlapping preset blocks and seals', () => {
  for (let lvl = 1; lvl <= 3; lvl++) {
    const cfg = getLevelConfig(lvl);
    const occupied = new Set<string>();
    for (const p of cfg.presetBlocks) {
      const shape = SHAPE_LIBRARY[p.shapeId];
      assert.ok(shape, `shape ${p.shapeId} must exist`);
      for (const sc of shape.cells) {
        const r = p.row + sc.dr;
        const c = p.col + sc.dc;
        assert.ok(r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE, `lvl ${lvl} ${p.shapeId} out of bounds at ${r},${c}`);
        const k = cellKey(r, c);
        assert.equal(occupied.has(k), false, `lvl ${lvl} overlap at ${k}`);
        occupied.add(k);
      }
    }
    for (const s of cfg.seals) {
      const k = cellKey(s.row, s.col);
      assert.equal(occupied.has(k), false, `lvl ${lvl} seal overlaps block at ${k}`);
    }
  }
});

test('no level starts with a pre-filled row or column and targetScore strictly increases', () => {
  let prevTarget = 0;
  for (let lvl = 1; lvl <= 10; lvl++) {
    const cfg = getLevelConfig(lvl);
    assert.ok(
      cfg.targetScore > prevTarget,
      `level ${lvl} targetScore (${cfg.targetScore}) must exceed level ${lvl - 1} (${prevTarget})`
    );
    prevTarget = cfg.targetScore;

    const { board } = buildLevelState(cfg);
    for (let r = 0; r < BOARD_SIZE; r++) {
      assert.equal(
        board[r].every((c) => c !== null),
        false,
        `level ${lvl} row ${r} must not start full`
      );
    }
    for (let c = 0; c < BOARD_SIZE; c++) {
      const colFull = Array.from({ length: BOARD_SIZE }, (_, r) => board[r][c]).every((cell) => cell !== null);
      assert.equal(colFull, false, `level ${lvl} col ${c} must not start full`);
    }
  }
});

test('buildLevelState loads level 1 preset blocks and numbered seals cleanly', () => {
  const cfg = getLevelConfig(1);
  const { board, seals } = buildLevelState(cfg);

  assert.equal(board.length, BOARD_SIZE);
  assert.equal(board[0].length, BOARD_SIZE);
  assert.ok(board[0][3] !== null, 'top tail tile should exist');
  assert.ok(board[1][2] !== null, 'sapphire domino should exist');
  assert.ok(seals[cellKey(0, 0)]?.remaining === 1, 'seal at 0,0 should have 1 charge');
  assert.ok(seals[cellKey(3, 4)]?.remaining === 2, 'seal at 3,4 should have 2 charges');
});

test('canPlacePiece rejects out-of-bounds and overlapping placements', () => {
  const board = createEmptyBoard();
  const bar = makePieceFromShape('bar_3_h', 'verdigris');
  const single = makePieceFromShape('paw_1', 'rose');

  assert.equal(canPlacePiece(board, bar, 0, 0), true);
  assert.equal(canPlacePiece(board, bar, 0, 3), true);
  assert.equal(canPlacePiece(board, bar, 0, 4), false, 'bar overflows right edge');
  assert.equal(canPlacePiece(board, bar, -1, 0), false, 'bar overflows top edge');

  const resolved = placePieceAndResolve(board, {}, single, 2, 2);
  assert.equal(canPlacePiece(resolved.board, single, 2, 2), false, 'cannot overlap filled cell');
  assert.equal(canPlacePiece(resolved.board, bar, 2, 1), false, 'bar overlaps cell 2,2');
  assert.equal(canPlacePiece(resolved.board, bar, 1, 1), true, 'adjacent row is clear');
});

test('completing a row clears all 6 cells and cracks/breaks seals on that row', () => {
  let board = createEmptyBoard();
  let seals = {
    [cellKey(0, 2)]: { remaining: 1, total: 1, runeIndex: 1 },
    [cellKey(0, 5)]: { remaining: 2, total: 2, runeIndex: 4 },
  };

  // Fill cols 0..4 on row 0
  for (let c = 0; c < 5; c++) {
    const res = placePieceAndResolve(board, seals, makePieceFromShape('paw_1', 'amber'), 0, c);
    board = res.board;
    seals = res.seals;
  }

  // Preview should show row 0 will clear when placing at (0,5)
  const lastPiece = makePieceFromShape('paw_1', 'sapphire');
  const preview = getPreviewClearedLines(board, lastPiece, 0, 5);
  assert.deepEqual(preview.rows, [0]);
  assert.deepEqual(preview.cols, []);

  // Resolve the clear
  const final = placePieceAndResolve(board, seals, lastPiece, 0, 5, 1);
  assert.deepEqual(final.clearedRows, [0]);
  assert.equal(final.linesCleared, 1);
  assert.equal(final.clearedCells.length, 6);
  assert.ok(final.board[0].every((cell) => cell === null));
  assert.equal(final.brokenSeals.length, 1);
  assert.equal(final.crackedSeals.length, 1);
  assert.equal(final.seals[cellKey(0, 2)], undefined, '1-charge seal is shattered');
  assert.equal(final.seals[cellKey(0, 5)]?.remaining, 1, '2-charge seal drops to 1');
  assert.ok(final.scoreGain >= 200, 'combo clear + seal bonuses grant strong score');
});

test('simultaneous row and column cross-clear awards multi-line bonus', () => {
  let board = createEmptyBoard();
  for (let i = 0; i < BOARD_SIZE; i++) {
    if (i === 3) continue;
    board = placePieceAndResolve(board, {}, makePieceFromShape('paw_1', 'ochre'), 3, i).board;
    board = placePieceAndResolve(board, {}, makePieceFromShape('paw_1', 'plum'), i, 3).board;
  }

  const res = placePieceAndResolve(board, {}, makePieceFromShape('paw_1', 'rose'), 3, 3);
  assert.deepEqual(res.clearedRows, [3]);
  assert.deepEqual(res.clearedCols, [3]);
  assert.equal(res.linesCleared, 2);
  assert.equal(res.clearedCells.length, 11);
  assert.ok(res.scoreGain > 210);
});

test('findBestHintMove prefers a line-clearing placement over non-clearing ones', () => {
  let board = createEmptyBoard();
  for (let c = 0; c < 5; c++) {
    board = placePieceAndResolve(board, {}, makePieceFromShape('paw_1', 'amber'), 4, c).board;
  }
  const tray = [
    makePieceFromShape('domino_h', 'sapphire'),
    makePieceFromShape('paw_1', 'verdigris'),
    null,
  ];
  const hint = findBestHintMove(board, {}, tray);
  assert.ok(hint !== null);
  assert.equal(hint.trayIndex, 1);
  assert.equal(hint.row, 4);
  assert.equal(hint.col, 5);
  assert.equal(hint.linesCleared, 1);
});

test('shatterCrowdedLines clears the fullest row and column and damages seals', () => {
  let board = createEmptyBoard();
  for (let c = 0; c < 5; c++) {
    board = placePieceAndResolve(board, {}, makePieceFromShape('paw_1', 'amber'), 2, c).board;
  }
  for (let r = 0; r < 4; r++) {
    if (r === 2) continue;
    board = placePieceAndResolve(board, {}, makePieceFromShape('paw_1', 'rose'), r, 1).board;
  }
  const seals = { [cellKey(2, 5)]: { remaining: 1, total: 1, runeIndex: 2 } };
  const result = shatterCrowdedLines(board, seals);

  assert.equal(result.shatteredRow, 2);
  assert.equal(result.shatteredCol, 1);
  assert.ok(result.board[2].every((cell) => cell === null));
  assert.ok(result.board.every((row) => row[1] === null));
  assert.equal(result.seals[cellKey(2, 5)], undefined);
});

test('generateFairTray always guarantees at least one valid move if empty cells exist', () => {
  const board = createEmptyBoard();
  // Leave only two isolated single cells empty
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if ((r === 0 && c === 0) || (r === 5 && c === 5)) continue;
      board[r][c] = {
        pieceId: 'fill',
        color: 'plum',
        motif: 'blank',
        faceVariant: 'smirk',
        edges: { top: false, right: false, bottom: false, left: false },
      };
    }
  }
  const tray = generateFairTray(board, () => 0.99, 3);
  assert.equal(tray.length, 3);
  assert.equal(hasAnyValidMove(board, tray), true);
});

test('calculateLevelProgress clamps safely between 0 and 100', () => {
  assert.equal(calculateLevelProgress(0, 400), 0);
  assert.equal(calculateLevelProgress(200, 400), 50);
  assert.equal(calculateLevelProgress(340, 400), 85);
  assert.equal(calculateLevelProgress(999, 400), 100);
  assert.equal(calculateLevelProgress(-20, 400), 0);
});
