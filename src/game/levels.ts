import type { LevelConfig } from './types';

export const CHAPTER_NAMES = [
  'Сумрачный Двор',
  'Туманные Крыши',
  'Забытый Склеп',
  'Лунная Колокольня',
  'Шёпот Катакомб',
  'Сад Воронов',
  'Чертог Луны',
];

/**
 * Handcrafted early levels closely echoing the iconic silhouette of the reference board,
 * followed by escalating procedural gothic levels.
 */
const HANDCRAFTED_LEVELS: LevelConfig[] = [
  {
    level: 1,
    chapter: 'Сумрачный Двор',
    targetScore: 1100,
    startingLives: 3,
    presetBlocks: [
      { row: 0, col: 3, shapeId: 'tail_1', color: 'amber', faceVariant: 'lantern' },
      { row: 0, col: 4, shapeId: 'corner_3_br', color: 'amber', faceVariant: 'lantern', badgeNumber: 3 },
      { row: 1, col: 2, shapeId: 'domino_h', color: 'sapphire', faceVariant: 'sleepy', badgeNumber: 4 },
      { row: 2, col: 1, shapeId: 'l_big_yellow', color: 'ochre', faceVariant: 'grin', badgeNumber: 7 },
      { row: 2, col: 0, shapeId: 'domino_v_paw', color: 'rose', faceVariant: 'stitched' },
      { row: 4, col: 0, shapeId: 'domino_v', color: 'amber', faceVariant: 'lantern', badgeNumber: 3 },
      { row: 4, col: 3, shapeId: 'domino_h_flip', color: 'rose', faceVariant: 'stitched' },
      { row: 5, col: 1, shapeId: 'gem_1', color: 'verdigris', faceVariant: 'owl', badgeNumber: 8 },
      { row: 4, col: 4, shapeId: 'corner_3_tl', color: 'verdigris', faceVariant: 'owl', badgeNumber: 8 },
    ],
    seals: [
      { row: 0, col: 0, charges: 1, runeIndex: 1 },
      { row: 3, col: 4, charges: 2, runeIndex: 4 },
    ],
  },
  {
    level: 2,
    chapter: 'Туманные Крыши',
    targetScore: 1450,
    startingLives: 3,
    presetBlocks: [
      { row: 0, col: 1, shapeId: 'bar_3_h', color: 'sapphire', faceVariant: 'sleepy' },
      { row: 1, col: 4, shapeId: 'domino_v', color: 'amber', faceVariant: 'lantern', badgeNumber: 5 },
      { row: 2, col: 0, shapeId: 'corner_3_tr', color: 'plum', faceVariant: 'smirk', badgeNumber: 2 },
      { row: 3, col: 2, shapeId: 'domino_h', color: 'ochre', faceVariant: 'grin', badgeNumber: 6 },
      { row: 4, col: 4, shapeId: 'domino_h_flip', color: 'rose', faceVariant: 'stitched' },
      { row: 5, col: 0, shapeId: 'gem_1', color: 'verdigris', faceVariant: 'owl', badgeNumber: 9 },
    ],
    seals: [
      { row: 0, col: 5, charges: 1, runeIndex: 2 },
      { row: 2, col: 3, charges: 2, runeIndex: 3 },
      { row: 5, col: 2, charges: 1, runeIndex: 5 },
    ],
  },
  {
    level: 3,
    chapter: 'Забытый Склеп',
    targetScore: 1850,
    startingLives: 3,
    presetBlocks: [
      { row: 0, col: 0, shapeId: 'domino_v_paw', color: 'plum', faceVariant: 'smirk' },
      { row: 0, col: 2, shapeId: 'corner_3_br', color: 'verdigris', faceVariant: 'owl', badgeNumber: 4 },
      { row: 2, col: 5, shapeId: 'bar_3_v', color: 'rose', faceVariant: 'stitched' },
      { row: 3, col: 0, shapeId: 'square_2', color: 'ochre', faceVariant: 'grin' },
      { row: 5, col: 2, shapeId: 'domino_h', color: 'sapphire', faceVariant: 'sleepy', badgeNumber: 7 },
    ],
    seals: [
      { row: 1, col: 1, charges: 2, runeIndex: 1 },
      { row: 2, col: 2, charges: 1, runeIndex: 3 },
      { row: 4, col: 3, charges: 2, runeIndex: 6 },
    ],
  },
];

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getLevelConfig(level: number): LevelConfig {
  const safeLevel = Math.max(1, Math.floor(level));
  if (safeLevel <= HANDCRAFTED_LEVELS.length) {
    return HANDCRAFTED_LEVELS[safeLevel - 1];
  }

  const chapter = CHAPTER_NAMES[(safeLevel - 1) % CHAPTER_NAMES.length];
  const targetScore = 1850 + (safeLevel - 3) * 400;
  const rng = seededRandom(safeLevel * 7919);

  // Place deterministic seals ensuring board remains spacious and playable
  const seals: LevelConfig['seals'] = [];
  const used = new Set<string>();
  const sealCount = Math.min(5, 3 + Math.floor((safeLevel - 2) / 2));

  for (let i = 0; i < sealCount; i++) {
    let r = Math.floor(rng() * 6);
    let c = Math.floor(rng() * 6);
    let guard = 0;
    while (used.has(`${r},${c}`) && guard < 20) {
      r = (r + 1) % 6;
      c = (c + 2) % 6;
      guard++;
    }
    used.add(`${r},${c}`);
    seals.push({
      row: r,
      col: c,
      charges: i % 2 === 0 ? 1 : 2,
      runeIndex: i + 1,
    });
  }

  // Add modest starter clutter blocks in guaranteed non-overlapping slots
  const starterShapes = ['paw_1', 'tail_1', 'domino_h', 'domino_v', 'gem_1'];
  const colors = ['amber', 'sapphire', 'ochre', 'rose', 'verdigris', 'plum'] as const;
  const faces = ['lantern', 'sleepy', 'grin', 'stitched', 'owl', 'smirk'] as const;
  const presetBlocks: LevelConfig['presetBlocks'] = [];

  for (let i = 0; i < 6; i++) {
    const colorIdx = Math.floor(rng() * colors.length);
    const shapeId = starterShapes[Math.floor(rng() * starterShapes.length)];
    const r = Math.floor(rng() * 5);
    const c = Math.floor(rng() * 5);
    const secondKey =
      shapeId === 'domino_h'
        ? `${r},${c + 1}`
        : shapeId === 'domino_v'
          ? `${r + 1},${c}`
          : null;
    if (used.has(`${r},${c}`) || (secondKey && used.has(secondKey))) {
      continue;
    }
    used.add(`${r},${c}`);
    if (secondKey) used.add(secondKey);
    presetBlocks.push({
      row: r,
      col: c,
      shapeId,
      color: colors[colorIdx],
      faceVariant: faces[colorIdx],
      badgeNumber: 2 + Math.floor(rng() * 8),
    });
  }

  return {
    level: safeLevel,
    chapter,
    targetScore,
    startingLives: 3,
    presetBlocks,
    seals,
  };
}
