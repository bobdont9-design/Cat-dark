import type { CatColor, CatFaceVariant, ShapeCell, TrayPiece } from './types';

export interface ShapeDefinition {
  id: string;
  name: string;
  weight: number;
  cells: ShapeCell[];
  rows: number;
  cols: number;
  defaultColor?: CatColor;
  defaultFace?: CatFaceVariant;
  defaultNumber?: number;
}

export const SHAPE_LIBRARY: Record<string, ShapeDefinition> = {
  tail_1: {
    id: 'tail_1',
    name: 'Хвостик',
    weight: 10,
    rows: 1,
    cols: 1,
    cells: [{ dr: 0, dc: 0, motif: 'tail' }],
    defaultColor: 'amber',
  },
  paw_1: {
    id: 'paw_1',
    name: 'Лапка',
    weight: 12,
    rows: 1,
    cols: 1,
    cells: [{ dr: 0, dc: 0, motif: 'paw' }],
    defaultColor: 'rose',
  },
  gem_1: {
    id: 'gem_1',
    name: 'Печать',
    weight: 7,
    rows: 1,
    cols: 1,
    cells: [{ dr: 0, dc: 0, motif: 'number' }],
    defaultColor: 'verdigris',
    defaultNumber: 8,
  },
  domino_h: {
    id: 'domino_h',
    name: 'Кот-двойка',
    weight: 16,
    rows: 1,
    cols: 2,
    cells: [
      { dr: 0, dc: 0, motif: 'number' },
      { dr: 0, dc: 1, motif: 'face' },
    ],
    defaultColor: 'sapphire',
    defaultFace: 'sleepy',
    defaultNumber: 4,
  },
  domino_h_flip: {
    id: 'domino_h_flip',
    name: 'Полосатый',
    weight: 14,
    rows: 1,
    cols: 2,
    cells: [
      { dr: 0, dc: 0, motif: 'stripes', stripesDir: 'v' },
      { dr: 0, dc: 1, motif: 'face' },
    ],
    defaultColor: 'amber',
    defaultFace: 'lantern',
  },
  domino_v: {
    id: 'domino_v',
    name: 'Страж',
    weight: 16,
    rows: 2,
    cols: 1,
    cells: [
      { dr: 0, dc: 0, motif: 'face' },
      { dr: 1, dc: 0, motif: 'number' },
    ],
    defaultColor: 'amber',
    defaultFace: 'lantern',
    defaultNumber: 3,
  },
  domino_v_paw: {
    id: 'domino_v_paw',
    name: 'Следы',
    weight: 12,
    rows: 2,
    cols: 1,
    cells: [
      { dr: 0, dc: 0, motif: 'paw' },
      { dr: 1, dc: 0, motif: 'paw' },
    ],
    defaultColor: 'rose',
  },
  bar_3_h: {
    id: 'bar_3_h',
    name: 'Длинный кот',
    weight: 13,
    rows: 1,
    cols: 3,
    cells: [
      { dr: 0, dc: 0, motif: 'face' },
      { dr: 0, dc: 1, motif: 'stripes', stripesDir: 'v' },
      { dr: 0, dc: 2, motif: 'paw' },
    ],
    defaultColor: 'verdigris',
    defaultFace: 'owl',
  },
  bar_3_h_num: {
    id: 'bar_3_h_num',
    name: 'Теневой кот',
    weight: 11,
    rows: 1,
    cols: 3,
    cells: [
      { dr: 0, dc: 0, motif: 'number' },
      { dr: 0, dc: 1, motif: 'stripes', stripesDir: 'v' },
      { dr: 0, dc: 2, motif: 'face' },
    ],
    defaultColor: 'plum',
    defaultFace: 'smirk',
    defaultNumber: 6,
  },
  bar_3_v: {
    id: 'bar_3_v',
    name: 'Башня',
    weight: 11,
    rows: 3,
    cols: 1,
    cells: [
      { dr: 0, dc: 0, motif: 'face' },
      { dr: 1, dc: 0, motif: 'stripes', stripesDir: 'h' },
      { dr: 2, dc: 0, motif: 'paw' },
    ],
    defaultColor: 'sapphire',
    defaultFace: 'sleepy',
  },
  corner_3_br: {
    id: 'corner_3_br',
    name: 'Угол',
    weight: 12,
    rows: 2,
    cols: 2,
    cells: [
      { dr: 0, dc: 0, motif: 'face' },
      { dr: 0, dc: 1, motif: 'face' },
      { dr: 1, dc: 1, motif: 'number' },
    ],
    defaultColor: 'amber',
    defaultFace: 'lantern',
    defaultNumber: 3,
  },
  corner_3_tl: {
    id: 'corner_3_tl',
    name: 'Гнездо',
    weight: 11,
    rows: 2,
    cols: 2,
    cells: [
      { dr: 0, dc: 1, motif: 'face' },
      { dr: 1, dc: 0, motif: 'paw' },
      { dr: 1, dc: 1, motif: 'number' },
    ],
    defaultColor: 'verdigris',
    defaultFace: 'owl',
    defaultNumber: 8,
  },
  corner_3_bl: {
    id: 'corner_3_bl',
    name: 'Арка',
    weight: 10,
    rows: 2,
    cols: 2,
    cells: [
      { dr: 0, dc: 0, motif: 'face' },
      { dr: 1, dc: 0, motif: 'paw' },
      { dr: 1, dc: 1, motif: 'stripes', stripesDir: 'h' },
    ],
    defaultColor: 'plum',
    defaultFace: 'smirk',
  },
  corner_3_tr: {
    id: 'corner_3_tr',
    name: 'Коготь',
    weight: 10,
    rows: 2,
    cols: 2,
    cells: [
      { dr: 0, dc: 0, motif: 'number' },
      { dr: 0, dc: 1, motif: 'face' },
      { dr: 1, dc: 0, motif: 'paw' },
    ],
    defaultColor: 'rose',
    defaultFace: 'stitched',
    defaultNumber: 5,
  },
  square_2: {
    id: 'square_2',
    name: 'Клубок',
    weight: 9,
    rows: 2,
    cols: 2,
    cells: [
      { dr: 0, dc: 0, motif: 'face' },
      { dr: 0, dc: 1, motif: 'stripes', stripesDir: 'h' },
      { dr: 1, dc: 0, motif: 'paw' },
      { dr: 1, dc: 1, motif: 'tail' },
    ],
    defaultColor: 'ochre',
    defaultFace: 'grin',
  },
  l_big_yellow: {
    id: 'l_big_yellow',
    name: 'Улыбка ночи',
    weight: 6,
    rows: 2,
    cols: 3,
    cells: [
      { dr: 0, dc: 0, motif: 'number' },
      { dr: 0, dc: 1, motif: 'stripes', stripesDir: 'v' },
      { dr: 0, dc: 2, motif: 'face' },
      { dr: 1, dc: 2, motif: 'paw' },
    ],
    defaultColor: 'ochre',
    defaultFace: 'grin',
    defaultNumber: 7,
  },
  l_small_rev: {
    id: 'l_small_rev',
    name: 'Крючок',
    weight: 7,
    rows: 2,
    cols: 3,
    cells: [
      { dr: 0, dc: 0, motif: 'face' },
      { dr: 1, dc: 0, motif: 'paw' },
      { dr: 1, dc: 1, motif: 'stripes', stripesDir: 'v' },
      { dr: 1, dc: 2, motif: 'number' },
    ],
    defaultColor: 'sapphire',
    defaultFace: 'sleepy',
    defaultNumber: 9,
  },
};

export const TRAY_SHAPE_IDS: string[] = Object.keys(SHAPE_LIBRARY);

export const COLOR_FACE_MAP: Record<CatColor, CatFaceVariant> = {
  amber: 'lantern',
  sapphire: 'sleepy',
  ochre: 'grin',
  rose: 'stitched',
  verdigris: 'owl',
  plum: 'smirk',
};

let pieceCounter = 1;

export function makePieceFromShape(
  shapeId: string,
  color: CatColor,
  badgeNumber?: number,
  faceVariant?: CatFaceVariant,
  customId?: string
): TrayPiece {
  const def = SHAPE_LIBRARY[shapeId] ?? SHAPE_LIBRARY.paw_1;
  return {
    id: customId ?? `p_${pieceCounter++}_${shapeId}`,
    shapeId: def.id,
    color,
    faceVariant: faceVariant ?? def.defaultFace ?? COLOR_FACE_MAP[color],
    badgeNumber: badgeNumber ?? def.defaultNumber,
    cells: def.cells.map((c) => ({ ...c })),
    rows: def.rows,
    cols: def.cols,
  };
}

export function resetPieceCounter(seed = 1): void {
  pieceCounter = seed;
}
