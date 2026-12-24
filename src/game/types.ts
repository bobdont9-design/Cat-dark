export const BOARD_SIZE = 6;

export type GameState = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type CatColor = 'amber' | 'sapphire' | 'ochre' | 'rose' | 'verdigris' | 'plum';

export type CatFaceVariant = 'lantern' | 'sleepy' | 'grin' | 'stitched' | 'owl' | 'smirk';

export type CellMotif = 'face' | 'tail' | 'paw' | 'stripes' | 'number' | 'blank';

export interface ShapeCell {
  dr: number;
  dc: number;
  motif: CellMotif;
  stripesDir?: 'h' | 'v';
}

export interface PieceEdges {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

export interface BoardCell {
  pieceId: string;
  color: CatColor;
  motif: CellMotif;
  faceVariant: CatFaceVariant;
  badgeNumber?: number;
  stripesDir?: 'h' | 'v';
  edges: PieceEdges;
}

export interface SealCell {
  /** Remaining clears needed to shatter this seal */
  remaining: number;
  /** Initial / display max charge */
  total: number;
  /** Decorative rune index shown in the top-left corner */
  runeIndex: number;
}

export interface TrayPiece {
  id: string;
  shapeId: string;
  color: CatColor;
  faceVariant: CatFaceVariant;
  badgeNumber?: number;
  cells: ShapeCell[];
  rows: number;
  cols: number;
}

export interface MoveResult {
  board: (BoardCell | null)[][];
  seals: Record<string, SealCell>;
  clearedRows: number[];
  clearedCols: number[];
  clearedCells: Array<{ r: number; c: number; color: CatColor }>;
  brokenSeals: Array<{ r: number; c: number }>;
  crackedSeals: Array<{ r: number; c: number; remaining: number }>;
  primedSeals: Array<{ r: number; c: number }>;
  placedCellsCount: number;
  scoreGain: number;
  linesCleared: number;
  comboMultiplier: number;
}

export interface HintMove {
  trayIndex: number;
  row: number;
  col: number;
  linesCleared: number;
  scoreEstimate: number;
}

export interface LevelConfig {
  level: number;
  chapter: string;
  targetScore: number;
  startingLives: number;
  presetBlocks: Array<{
    row: number;
    col: number;
    shapeId: string;
    color: CatColor;
    faceVariant: CatFaceVariant;
    badgeNumber?: number;
  }>;
  seals: Array<{
    row: number;
    col: number;
    charges: number;
    runeIndex: number;
  }>;
}

export interface ColorPalette {
  id: CatColor;
  label: string;
  top: string;
  bottom: string;
  border: string;
  highlight: string;
  ink: string;
  eye: string;
  particle: string;
}

export const CAT_PALETTES: Record<CatColor, ColorPalette> = {
  amber: {
    id: 'amber',
    label: 'Янтарный',
    top: '#c96f2d',
    bottom: '#874115',
    border: '#f0b174',
    highlight: 'rgba(255, 224, 182, 0.34)',
    ink: '#2d1406',
    eye: '#ffe7a6',
    particle: '#e8954d',
  },
  sapphire: {
    id: 'sapphire',
    label: 'Лунный',
    top: '#396b9e',
    bottom: '#204065',
    border: '#8cbce8',
    highlight: 'rgba(205, 232, 255, 0.28)',
    ink: '#0d1d30',
    eye: '#d6efff',
    particle: '#6ea8df',
  },
  ochre: {
    id: 'ochre',
    label: 'Свечной',
    top: '#bf9330',
    bottom: '#7d5c16',
    border: '#f0d47e',
    highlight: 'rgba(255, 244, 198, 0.32)',
    ink: '#2b1e05',
    eye: '#fff4c2',
    particle: '#e3bb52',
  },
  rose: {
    id: 'rose',
    label: 'Рубиновый',
    top: '#a94868',
    bottom: '#6d263e',
    border: '#e592ad',
    highlight: 'rgba(255, 212, 226, 0.28)',
    ink: '#2b0d17',
    eye: '#ffd6e4',
    particle: '#d46e90',
  },
  verdigris: {
    id: 'verdigris',
    label: 'Полынный',
    top: '#36805d',
    bottom: '#1f523a',
    border: '#86cfa9',
    highlight: 'rgba(200, 255, 226, 0.26)',
    ink: '#0b2217',
    eye: '#d4ffe8',
    particle: '#5eb88d',
  },
  plum: {
    id: 'plum',
    label: 'Сумеречный',
    top: '#714e8a',
    bottom: '#472c5b',
    border: '#bfa0d9',
    highlight: 'rgba(232, 212, 250, 0.26)',
    ink: '#1a0e24',
    eye: '#f0dbff',
    particle: '#9f79bd',
  },
};

export const ALL_CAT_COLORS: CatColor[] = [
  'amber',
  'sapphire',
  'ochre',
  'rose',
  'verdigris',
  'plum',
];
