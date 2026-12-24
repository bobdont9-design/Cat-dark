import type { PointerEvent as ReactPointerEvent } from 'react';
import { CAT_PALETTES, type TrayPiece } from '../game/types';
import { cellKey, computeEdgesForPiece } from '../game/rules';
import { resolveColorBorderHex, UI_SPRITES } from '../game/sprites';
import { BlockCellArt, getConnectedRadius } from './BoardView';

interface TrayViewProps {
  tray: (TrayPiece | null)[];
  selectedSlot: number | null;
  draggingSlot: number | null;
  hintSlot: number | null;
  unplayableSlots: Set<number>;
  onSelectSlot: (slotIndex: number) => void;
  onStartDrag: (slotIndex: number, e: ReactPointerEvent<HTMLButtonElement>) => void;
}

export function PieceMiniPreview({
  piece,
  cellSize = 36,
}: {
  piece: TrayPiece;
  cellSize?: number;
}) {
  const edgesMap = computeEdgesForPiece(piece.cells);
  const byKey = new Map(piece.cells.map((c) => [cellKey(c.dr, c.dc), c]));
  const bridgeColor = resolveColorBorderHex(piece.color);

  return (
    <div
      className="grid relative pointer-events-none"
      style={{
        gridTemplateColumns: `repeat(${piece.cols}, ${cellSize}px)`,
        gridTemplateRows: `repeat(${piece.rows}, ${cellSize}px)`,
        gap: '1px',
      }}
    >
      {Array.from({ length: piece.rows }).map((_, r) =>
        Array.from({ length: piece.cols }).map((__, c) => {
          const k = cellKey(r, c);
          const sc = byKey.get(k);
          if (!sc) return <div key={k} />;
          const edges = edgesMap.get(k) ?? {
            top: false,
            right: false,
            bottom: false,
            left: false,
          };
          return (
            <div
              key={k}
              className="relative flex items-center justify-center"
              style={{
                borderRadius: getConnectedRadius(edges, 6),
                marginTop: edges.top ? '-1px' : 0,
                marginBottom: edges.bottom ? '-1px' : 0,
                marginLeft: edges.left ? '-1px' : 0,
                marginRight: edges.right ? '-1px' : 0,
                boxShadow: `0 2px 6px rgba(0,0,0,0.65), 0 0 0 1px ${bridgeColor}aa`,
              }}
            >
              <BlockCellArt
                compact
                cell={{
                  color: piece.color,
                  motif: sc.motif,
                  faceVariant: piece.faceVariant,
                  badgeNumber: piece.badgeNumber,
                  stripesDir: sc.stripesDir,
                }}
              />
            </div>
          );
        })
      )}
    </div>
  );
}

export function TrayView({
  tray,
  selectedSlot,
  draggingSlot,
  hintSlot,
  unplayableSlots,
  onSelectSlot,
  onStartDrag,
}: TrayViewProps) {
  return (
    <div
      data-testid="piece-tray"
      className="relative w-full aspect-[299/93] flex items-center px-[3.5%] py-[3%] gap-[2.8%] drop-shadow-[0_14px_26px_rgba(0,0,0,0.75)]"
    >
      {/* Real weathered 3-slot dark stone tray dock sprite (with etched 1, 2, 3) */}
      <img
        src={UI_SPRITES.trayDock}
        alt=""
        draggable={false}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
      />

      {tray.map((piece, idx) => {
        if (!piece) {
          return (
            <div
              key={`empty-${idx}`}
              className="relative z-10 flex-1 h-full rounded-[10px]"
              aria-hidden="true"
            />
          );
        }

        const isSelected = selectedSlot === idx;
        const isDragging = draggingSlot === idx;
        const isHint = hintSlot === idx && !isDragging;
        const isBlocked = unplayableSlots.has(idx);
        const pal = CAT_PALETTES[piece.color];

        // Scale nicely so 3-wide bars fit cleanly inside each carved stone slot
        const maxDim = Math.max(piece.rows, piece.cols);
        const cellSize = maxDim >= 3 ? 30 : maxDim === 2 ? 36 : 44;

        return (
          <button
            key={piece.id}
            type="button"
            data-testid={`tray-slot-${idx}`}
            aria-label={`Фигура ${idx + 1}: ${pal.label} кот, ${piece.cells.length} кл.${isBlocked ? ', нет места' : ''}`}
            aria-pressed={isSelected}
            onPointerDown={(e) => {
              if (e.button !== 0 && e.pointerType === 'mouse') return;
              onStartDrag(idx, e);
            }}
            onClick={() => onSelectSlot(idx)}
            className={`relative z-10 flex-1 h-full rounded-[10px] flex items-center justify-center transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#e6c484] ${
              isDragging
                ? 'opacity-25 scale-90 cursor-grabbing'
                : isSelected
                  ? 'scale-[1.06] cursor-grab'
                  : isBlocked
                    ? 'opacity-45 grayscale-[45%] cursor-not-allowed'
                    : 'hover:scale-[1.05] cursor-grab'
            }`}
            style={{
              boxShadow: isSelected
                ? `0 0 0 2px ${pal.border}, 0 0 16px rgba(232, 186, 102, 0.35)`
                : isHint
                  ? '0 0 0 2px #f0ca78, 0 0 14px rgba(232,182,86,0.4)'
                  : 'none',
              touchAction: 'none',
            }}
          >
            <PieceMiniPreview piece={piece} cellSize={cellSize} />
          </button>
        );
      })}
    </div>
  );
}
