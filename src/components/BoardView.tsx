import { forwardRef, useMemo } from 'react';
import {
  BOARD_SIZE,
  CAT_PALETTES,
  type BoardCell,
  type HintMove,
  type SealCell,
  type TrayPiece,
} from '../game/types';
import { cellKey } from '../game/rules';
import {
  resolveColorBorderHex,
  resolveSealSprite,
  resolveTileSprite,
  UI_SPRITES,
} from '../game/sprites';

interface BoardViewProps {
  board: (BoardCell | null)[][];
  seals: Record<string, SealCell>;
  activePiece: TrayPiece | null;
  hoverAnchor: { row: number; col: number } | null;
  hoverValid: boolean;
  previewClearRows: number[];
  previewClearCols: number[];
  clearingKeys: Set<string>;
  brokenSealKeys: Set<string>;
  recentPlacedKeys: Set<string>;
  hintMove: HintMove | null;
  hintPiece: TrayPiece | null;
  shaking: boolean;
  interactive?: boolean;
  onCellHover?: (row: number, col: number) => void;
  onBoardLeave?: () => void;
  onCellClick?: (row: number, col: number) => void;
}

export function BlockCellArt({
  cell,
  compact = false,
  variantSeed = 0,
}: {
  cell: Pick<BoardCell, 'color' | 'motif' | 'faceVariant' | 'badgeNumber' | 'stripesDir'>;
  compact?: boolean;
  variantSeed?: number;
}) {
  const spec = resolveTileSprite(cell, variantSeed);

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center rounded-[inherit] ${
        spec.hasCatEars ? 'overflow-visible' : 'overflow-hidden'
      }`}
    >
      <img
        src={spec.src}
        alt=""
        draggable={false}
        className={`w-full h-full select-none pointer-events-none ${
          spec.hasCatEars
            ? 'object-contain origin-bottom scale-[1.02] drop-shadow-[0_2px_4px_rgba(0,0,0,0.62)]'
            : 'object-cover'
        }`}
        style={spec.filter ? { filter: spec.filter } : undefined}
      />
      {cell.motif === 'number' && !spec.hasBakedNumber && (
        <span
          className={`absolute inset-0 flex items-center justify-center font-display font-bold leading-none tabular-nums pointer-events-none ${
            compact ? 'text-base' : 'text-2xl sm:text-3xl'
          }`}
          style={{
            color: '#1b130c',
            textShadow: '0 1px 0 rgba(255,234,196,0.38)',
          }}
        >
          {cell.badgeNumber ?? 3}
        </span>
      )}
    </div>
  );
}

export function getConnectedRadius(edges: BoardCell['edges'], base = 8): string {
  const tl = !edges.top && !edges.left ? base : 2;
  const tr = !edges.top && !edges.right ? base : 2;
  const br = !edges.bottom && !edges.right ? base : 2;
  const bl = !edges.bottom && !edges.left ? base : 2;
  return `${tl}px ${tr}px ${br}px ${bl}px`;
}

export const BoardView = forwardRef<HTMLDivElement, BoardViewProps>(function BoardView(
  {
    board,
    seals,
    activePiece,
    hoverAnchor,
    hoverValid,
    previewClearRows,
    previewClearCols,
    clearingKeys,
    brokenSealKeys,
    recentPlacedKeys,
    hintMove,
    hintPiece,
    shaking,
    interactive = true,
    onCellHover,
    onBoardLeave,
    onCellClick,
  },
  ref
) {
  const ghostKeys = useMemo(() => {
    const map = new Map<string, boolean>();
    if (!activePiece || !hoverAnchor) return map;
    for (const sc of activePiece.cells) {
      const r = hoverAnchor.row + sc.dr;
      const c = hoverAnchor.col + sc.dc;
      if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
        map.set(cellKey(r, c), hoverValid);
      }
    }
    return map;
  }, [activePiece, hoverAnchor, hoverValid]);

  const hintKeys = useMemo(() => {
    const set = new Set<string>();
    if (!hintMove || !hintPiece) return set;
    for (const sc of hintPiece.cells) {
      set.add(cellKey(hintMove.row + sc.dr, hintMove.col + sc.dc));
    }
    return set;
  }, [hintMove, hintPiece]);

  const clearRowSet = useMemo(() => new Set(previewClearRows), [previewClearRows]);
  const clearColSet = useMemo(() => new Set(previewClearCols), [previewClearCols]);

  return (
    <div
      ref={ref}
      onMouseLeave={onBoardLeave}
      data-testid="game-board"
      className={`relative w-full aspect-square p-[13px] min-[400px]:p-[14px] sm:p-[20px] ${shaking ? 'anim-board-shake' : ''}`}
      style={{
        background: 'radial-gradient(circle at 50% 45%, #1c1916 0%, #110f0e 78%, #0a0908 100%)',
        borderRadius: '18px',
        boxShadow: '0 24px 54px rgba(0,0,0,0.82), inset 0 2px 18px rgba(0,0,0,0.75)',
      }}
    >
      {/* 6x6 stone grid */}
      <div
        data-board-grid="true"
        className="grid grid-cols-6 grid-rows-6 gap-[3px] min-[400px]:gap-[3.5px] sm:gap-[4px] w-full h-full relative z-10"
      >
        {Array.from({ length: BOARD_SIZE }).map((_, r) =>
          Array.from({ length: BOARD_SIZE }).map((__, c) => {
            const key = cellKey(r, c);
            const cell = board[r][c];
            const seal = seals[key];
            const isClearing = clearingKeys.has(key);
            const isSealBreaking = brokenSealKeys.has(key);
            const isRecent = recentPlacedKeys.has(key);
            const ghostState = ghostKeys.get(key);
            const isHint = hintKeys.has(key) && !cell;
            const willClearLine = clearRowSet.has(r) || clearColSet.has(c);

            const pal = cell ? CAT_PALETTES[cell.color] : null;
            const labelParts = [`Клетка ${r + 1}, ${c + 1}`];
            if (cell) labelParts.push(`кот ${pal?.label ?? ''}`);
            if (seal) labelParts.push(`печать, осталось ${seal.remaining}`);

            const sealSpec = seal ? resolveSealSprite(seal.remaining) : null;

            return (
              <button
                key={key}
                type="button"
                disabled={!interactive}
                aria-label={labelParts.join(', ')}
                data-cell={`${r}-${c}`}
                data-filled={cell ? '1' : '0'}
                data-seal={seal ? String(seal.remaining) : undefined}
                onMouseEnter={() => onCellHover?.(r, c)}
                onFocus={() => onCellHover?.(r, c)}
                onClick={() => onCellClick?.(r, c)}
                className={`relative w-full h-full flex items-center justify-center rounded-[8px] transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#dfc082] focus-visible:z-20 ${
                  interactive ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {/* Base painted weathered empty stone tile */}
                <div className="absolute inset-0 rounded-[8px] overflow-hidden bg-[#1a1816]">
                  {!cell && !seal && (
                    <img
                      src={UI_SPRITES.emptyTile}
                      alt=""
                      draggable={false}
                      className="w-full h-full object-cover opacity-55 brightness-90 pointer-events-none select-none"
                    />
                  )}
                  {!cell && seal && sealSpec && (
                    <div className="relative w-full h-full">
                      <img
                        src={sealSpec.src}
                        alt=""
                        draggable={false}
                        className="w-full h-full object-cover pointer-events-none select-none"
                      />
                      {!sealSpec.hasExactBakedDigit && (
                        <span
                          className="absolute inset-0 flex items-center justify-center font-display font-bold text-2xl sm:text-3xl text-[#f0cfa0] tabular-nums"
                          style={{ textShadow: '0 2px 5px rgba(0,0,0,0.9)' }}
                        >
                          {seal.remaining}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Occupied painted gothic cat stone block */}
                {cell && pal && (() => {
                  const seed = r * 11 + c * 17;
                  const spriteMeta = resolveTileSprite(cell, seed);
                  return (
                    <div
                      className={`absolute flex items-center justify-center transition-transform duration-150 ${
                        isClearing ? 'anim-clear-flash' : isRecent ? 'anim-pop-in' : ''
                      }`}
                      style={{
                        top: cell.edges.top ? '-1px' : '0px',
                        bottom: cell.edges.bottom ? '-1px' : '0px',
                        left: cell.edges.left ? '-1px' : '0px',
                        right: cell.edges.right ? '-1px' : '0px',
                        zIndex: isClearing ? 15 : spriteMeta.hasCatEars ? 8 : 5,
                        borderRadius: getConnectedRadius(cell.edges, 8),
                        boxShadow: spriteMeta.hasCatEars
                          ? 'none'
                          : [
                              `0 3px 6px rgba(0,0,0,0.58)`,
                              `0 0 0 1px ${resolveColorBorderHex(cell.color)}99`,
                            ].join(', '),
                      }}
                    >
                      <BlockCellArt cell={cell} variantSeed={seed} />

                    {/* Subtle connection bridge glow for multi-cell pieces */}
                    {cell.edges.right && (
                      <span
                        className="absolute -right-[2px] top-[12%] bottom-[12%] w-[4px] pointer-events-none z-10"
                        style={{ backgroundColor: resolveColorBorderHex(cell.color), opacity: 0.72 }}
                        aria-hidden="true"
                      />
                    )}
                    {cell.edges.bottom && (
                      <span
                        className="absolute -bottom-[2px] left-[12%] right-[12%] h-[4px] pointer-events-none z-10"
                        style={{ backgroundColor: resolveColorBorderHex(cell.color), opacity: 0.72 }}
                        aria-hidden="true"
                      />
                    )}

                    {/* Active wax seal badge when block rests over a seal */}
                    {seal && (
                      <span
                        className="absolute top-0.5 right-0.5 min-w-[19px] h-[19px] px-1 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums z-20"
                        style={{
                          background: seal.remaining > 1 ? '#7d2626' : '#a87228',
                          color: '#fff2d6',
                          boxShadow: '0 0 0 1.5px rgba(242, 214, 152, 0.8), 0 2px 5px rgba(0,0,0,0.75)',
                        }}
                        title="Очистите линию, чтобы снять печать"
                      >
                        {seal.remaining}
                      </span>
                    )}
                    </div>
                  );
                })()}

                {/* Clear-line telegraph highlight */}
                {willClearLine && !isClearing && (
                  <div
                    className="absolute inset-0 rounded-[8px] pointer-events-none z-10"
                    style={{
                      background: 'rgba(232, 184, 92, 0.3)',
                      boxShadow: 'inset 0 0 0 2px rgba(252, 224, 142, 0.92), 0 0 12px rgba(232, 178, 86, 0.32)',
                    }}
                    aria-hidden="true"
                  />
                )}

                {/* Hint outline */}
                {isHint && ghostState === undefined && (
                  <div
                    className="absolute inset-[1px] rounded-[8px] pointer-events-none z-10 anim-hint-pulse"
                    style={{
                      border: '2px dashed #efd086',
                      background: 'rgba(224, 176, 82, 0.22)',
                    }}
                    aria-hidden="true"
                  />
                )}

                {/* Ghost drag/hover preview */}
                {ghostState !== undefined && activePiece && (
                  <div
                    className="absolute inset-[1px] rounded-[8px] pointer-events-none z-20 transition-opacity duration-100"
                    style={{
                      background: ghostState
                        ? `${CAT_PALETTES[activePiece.color].top}88`
                        : 'rgba(168, 42, 42, 0.42)',
                      border: ghostState
                        ? `2px solid ${CAT_PALETTES[activePiece.color].border}`
                        : '2px solid #df6b6b',
                    }}
                    aria-hidden="true"
                  />
                )}

                {/* Seal shatter ring */}
                {isSealBreaking && (
                  <div
                    className="absolute inset-0 rounded-full border-2 border-[#f2ca78] pointer-events-none z-30 anim-seal-break"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Ornate wrought-iron thorn vine frame directly from the user's sprite sheet */}
      <img
        src={UI_SPRITES.frameBoardOuter}
        alt=""
        draggable={false}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-20 drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
});
