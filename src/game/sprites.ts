import type { BoardCell, CatColor, CatFaceVariant, CellMotif } from './types';

export const UI_SPRITES = {
  emptyTile: './assets/sprites/tile_empty_paw.png',
  seal1: './assets/sprites/seal_1.png',
  seal2: './assets/sprites/seal_2.png',
  frameBoardOuter: './assets/sprites/frame_board_outer.png',
  cornerTL: './assets/sprites/corner_tl.png',
  cornerTR: './assets/sprites/corner_tr.png',
  cornerThornTL: './assets/sprites/corner_thorn_tl.png',
  cornerThornTR: './assets/sprites/corner_thorn_tr.png',
  cornerThornBL: './assets/sprites/corner_thorn_bl.png',
  cornerThornBR: './assets/sprites/corner_thorn_br.png',
  plaqueLevel: './assets/sprites/plaque_level.png',
  plaqueScore: './assets/sprites/plaque_score.png',
  plaqueChapter: './assets/sprites/plaque_chapter.png',
  livesCapsule: './assets/sprites/lives_capsule.png',
  btnHint: './assets/sprites/btn_hint.png',
  btnSettings: './assets/sprites/btn_settings.png',
  progressFrame: './assets/sprites/progress_frame.png',
  trayDock: './assets/sprites/tray_dock.png',
  headAmber: './assets/sprites/head_amber.png',
  headOchre: './assets/sprites/head_ochre.png',
  headSapphire: './assets/sprites/head_sapphire.png',
  medallionPawPlum: './assets/sprites/medallion_paw_plum.png',
  medallionPawIron: './assets/sprites/medallion_paw_iron.png',
  medallionEmerald: './assets/sprites/medallion_emerald.png',
  medallionRuby: './assets/sprites/medallion_ruby.png',
  medallionClaws: './assets/sprites/medallion_claws.png',
  iconClawPaw: './assets/sprites/icon_claw_paw.png',
  runeDiamond: './assets/sprites/rune_diamond.png',
  runeShield: './assets/sprites/rune_shield.png',
  runeHex: './assets/sprites/rune_hex.png',
} as const;

export interface TileSpriteSpec {
  src: string;
  /** Whether the baked sprite already contains the visible number digit */
  hasBakedNumber?: boolean;
  /** Whether the tile silhouette has pointed cat ears extending above the stone square */
  hasCatEars?: boolean;
  /** Optional subtle CSS filter to harmonize color when reusing a carved stone motif */
  filter?: string;
}

const FACE_BY_COLOR: Record<CatColor, string> = {
  amber: './assets/sprites/cat_amber.png',
  sapphire: './assets/sprites/cat_sapphire.png',
  ochre: './assets/sprites/cat_ochre.png',
  rose: './assets/sprites/cat_rose.png',
  verdigris: './assets/sprites/cat_verdigris.png',
  plum: './assets/sprites/cat_rose.png',
};

const PAW_BY_COLOR: Record<CatColor, string> = {
  amber: './assets/sprites/tile_stone_clawpaw.png',
  sapphire: './assets/sprites/tile_sapphire_paw.png',
  ochre: './assets/sprites/tile_ochre_clawpaw_ears.png',
  rose: './assets/sprites/tile_rose_deep_paw.png',
  verdigris: './assets/sprites/tile_verdigris_paw.png',
  plum: './assets/sprites/tile_plum_paw.png',
};

const BASE_BY_COLOR: Record<CatColor, string> = {
  amber: './assets/sprites/base_amber.png',
  sapphire: './assets/sprites/tile_sapphire_4.png',
  ochre: './assets/sprites/tile_ochre_7.png',
  rose: './assets/sprites/base_rose.png',
  verdigris: './assets/sprites/base_verdigris.png',
  plum: './assets/sprites/base_plum.png',
};

export function resolveTileSprite(
  cell: Pick<BoardCell, 'color' | 'motif' | 'faceVariant' | 'badgeNumber'>,
  variantSeed = 0
): TileSpriteSpec {
  const { color, motif, faceVariant, badgeNumber } = cell;
  const v = Math.abs(Math.trunc(variantSeed));

  // Cat face portraits blended with new creepy cat-eared gothic mouths
  if (motif === 'face') {
    if (color === 'amber') {
      if (v % 3 === 1) {
        return { src: './assets/sprites/mouth_amber_grin.png', hasCatEars: true };
      }
      if (faceVariant === 'lantern') {
        return {
          src: badgeNumber === 3 && v % 2 === 0
            ? './assets/sprites/cat_amber_hiss.png'
            : './assets/sprites/cat_amber.png',
        };
      }
      return { src: FACE_BY_COLOR.amber };
    }
    if (color === 'sapphire' && v % 3 === 2) {
      return { src: './assets/sprites/mouth_sapphire_grin.png', hasCatEars: true };
    }
    if (color === 'plum') {
      if (v % 3 === 0) return { src: './assets/sprites/mouth_plum_ears.png', hasCatEars: true };
      if (v % 3 === 1) return { src: './assets/sprites/mouth_dark_ears.png', hasCatEars: true };
      return { src: FACE_BY_COLOR.plum, filter: 'hue-rotate(24deg) saturate(0.85) brightness(0.95)' };
    }
    return { src: FACE_BY_COLOR[color] };
  }

  // Clawed, stitched, and fanged mouth stone tiles
  if (motif === 'stripes') {
    if (color === 'amber') {
      const m = v % 4;
      if (m === 0) return { src: './assets/sprites/scar_amber_stitch.png' };
      if (m === 1) return { src: './assets/sprites/mouth_amber_lips.png' };
      if (m === 2) return { src: './assets/sprites/mouth_brown_roar.png' };
      return { src: './assets/sprites/tile_amber_claw3.png' };
    }
    if (color === 'ochre') {
      if (v % 3 === 1) return { src: './assets/sprites/mouth_stone_fangs.png' };
      return { src: './assets/sprites/tile_ochre_stripes.png' };
    }
    if (color === 'rose') {
      if (v % 2 === 0) return { src: './assets/sprites/mouth_rose_lips.png' };
      return { src: './assets/sprites/tile_amber_claw4.png', filter: 'hue-rotate(-36deg) saturate(0.88) brightness(0.94)' };
    }
    if (color === 'verdigris') {
      if (v % 2 === 0) return { src: './assets/sprites/mouth_verdigris_stitched.png' };
      return { src: './assets/sprites/tile_grey_stripes.png', filter: 'hue-rotate(115deg) saturate(1.15) brightness(0.94)' };
    }
    if (color === 'sapphire') {
      if (v % 2 === 0) return { src: './assets/sprites/mouth_sapphire_fangs.png' };
      return { src: './assets/sprites/mouth_sapphire_grin.png', hasCatEars: true };
    }
    if (v % 2 === 0) return { src: './assets/sprites/mouth_plum_ears.png', hasCatEars: true };
    return { src: './assets/sprites/mouth_dark_ears.png', hasCatEars: true };
  }

  // Curled tail tiles (with occasional stone mouth variation on non-level-1 seeds)
  if (motif === 'tail') {
    if (color === 'amber') return { src: './assets/sprites/tile_amber_tail.png' };
    if (color === 'rose') return { src: './assets/sprites/tile_rose_tail.png' };
    if (color === 'ochre') return { src: './assets/sprites/tile_amber_tail.png', filter: 'hue-rotate(18deg) saturate(0.95) brightness(1.06)' };
    if (color === 'verdigris') return { src: './assets/sprites/tile_amber_tail.png', filter: 'hue-rotate(118deg) saturate(0.75) brightness(0.95)' };
    if (color === 'sapphire') return { src: './assets/sprites/tile_amber_tail.png', filter: 'hue-rotate(188deg) saturate(0.78) brightness(0.95)' };
    return { src: './assets/sprites/tile_rose_tail.png', filter: 'hue-rotate(28deg) saturate(0.82) brightness(0.92)' };
  }

  // Paw print & vine-wrapped claw tiles
  if (motif === 'paw') {
    if (color === 'ochre') {
      return { src: './assets/sprites/tile_ochre_clawpaw_ears.png', hasCatEars: true };
    }
    if (color === 'amber' && v % 2 === 0) {
      return { src: './assets/sprites/tile_stone_clawpaw_vines.png' };
    }
    if (color === 'verdigris' && v % 3 === 1) {
      return { src: './assets/sprites/mouth_verdigris_stitched.png' };
    }
    if (color === 'rose' && v % 3 === 2) {
      return { src: './assets/sprites/mouth_rose_lips.png' };
    }
    if (color === 'sapphire' && v % 3 === 1) {
      return { src: './assets/sprites/mouth_sapphire_fangs.png' };
    }
    if (color === 'plum' && v % 3 === 1) {
      return { src: './assets/sprites/mouth_plum_ears.png', hasCatEars: true };
    }
    return { src: PAW_BY_COLOR[color] };
  }

  // Numbered carved stone tiles (exact baked matches from both sprite sheets)
  if (motif === 'number') {
    if (color === 'amber' && badgeNumber === 3) {
      return { src: './assets/sprites/tile_amber_3.png', hasBakedNumber: true };
    }
    if (color === 'sapphire' && badgeNumber === 4) {
      return { src: './assets/sprites/tile_sapphire_4.png', hasBakedNumber: true };
    }
    if (color === 'rose' && badgeNumber === 5) {
      return { src: './assets/sprites/tile_rose_5_ears.png', hasBakedNumber: true, hasCatEars: true };
    }
    if (color === 'ochre' && badgeNumber === 7) {
      return { src: './assets/sprites/tile_ochre_7.png', hasBakedNumber: true };
    }
    if (color === 'verdigris' && badgeNumber === 8) {
      return {
        src: v % 2 === 0
          ? './assets/sprites/tile_verdigris_8_vines.png'
          : './assets/sprites/tile_verdigris_8.png',
        hasBakedNumber: true,
      };
    }
    // Fallback clean weathered stone base + dynamic serif numeral
    return { src: BASE_BY_COLOR[color], hasBakedNumber: false };
  }

  // Blank weathered stone cell — mix in carved mouths & vines for visual depth
  if (color === 'amber' && v % 3 === 0) return { src: './assets/sprites/mouth_brown_roar.png' };
  if (color === 'ochre' && v % 3 === 0) return { src: './assets/sprites/mouth_stone_fangs.png' };
  if (color === 'plum' && v % 2 === 0) return { src: './assets/sprites/mouth_dark_ears.png', hasCatEars: true };
  if (color === 'verdigris' && v % 3 === 0) return { src: './assets/sprites/mouth_verdigris_stitched.png' };
  return { src: BASE_BY_COLOR[color], hasBakedNumber: false };
}

export function resolveSealSprite(remaining: number): { src: string; hasExactBakedDigit: boolean } {
  if (remaining === 1) return { src: UI_SPRITES.seal1, hasExactBakedDigit: true };
  if (remaining === 2) return { src: UI_SPRITES.seal2, hasExactBakedDigit: true };
  return { src: UI_SPRITES.seal2, hasExactBakedDigit: false };
}

export function resolveColorBorderHex(color: CatColor): string {
  switch (color) {
    case 'amber':
      return '#b8713e';
    case 'sapphire':
      return '#527da6';
    case 'ochre':
      return '#b89b4b';
    case 'rose':
      return '#9c5266';
    case 'verdigris':
      return '#4e856d';
    case 'plum':
      return '#7b5d8f';
  }
}

export type { CatFaceVariant, CellMotif };
