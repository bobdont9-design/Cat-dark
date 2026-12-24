import { UI_SPRITES } from '../game/sprites';

/**
 * Gothic crest lockup built directly from the user's painted cat portrait
 * medallions, wrought-iron thorn corners, and carved serif wordmark «ТЕНИ ЛАП».
 */
export function TitleEmblem({ className = 'w-full max-w-[380px]' }: { className?: string }) {
  return (
    <div className={`relative flex flex-col items-center ${className}`} role="img" aria-label="Тени Лап">
      {/* Trio of painted gothic cat medallions */}
      <div className="flex items-end justify-center gap-3 sm:gap-4 mb-2">
        <img
          src={UI_SPRITES.headSapphire}
          alt=""
          draggable={false}
          className="w-12 h-12 sm:w-14 sm:h-14 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)] -rotate-6 translate-y-1"
        />
        <img
          src={UI_SPRITES.headAmber}
          alt=""
          draggable={false}
          className="w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.88)] z-10"
        />
        <img
          src={UI_SPRITES.headOchre}
          alt=""
          draggable={false}
          className="w-12 h-12 sm:w-14 sm:h-14 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)] rotate-6 translate-y-1"
        />
      </div>

      {/* Carved wooden plaque wordmark */}
      <div className="relative w-full max-w-[360px] flex items-center justify-center py-3 px-6">
        <img
          src={UI_SPRITES.plaqueChapter}
          alt=""
          draggable={false}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_10px_22px_rgba(0,0,0,0.78)]"
        />
        <span
          className="relative z-10 font-display text-4xl sm:text-5xl font-bold tracking-[0.12em] text-[#f0dfc2] leading-none whitespace-nowrap"
          style={{ textShadow: '0 2px 6px rgba(0,0,0,0.92)' }}
        >
          ТЕНИ ЛАП
        </span>
      </div>

      {/* Ornamental rune trio below wordmark */}
      <div className="mt-2.5 flex items-center gap-3 opacity-85" aria-hidden="true">
        <img src={UI_SPRITES.runeDiamond} alt="" draggable={false} className="w-5 h-5 object-contain" />
        <img src={UI_SPRITES.medallionRuby} alt="" draggable={false} className="w-7 h-7 object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.7)]" />
        <img src={UI_SPRITES.runeHex} alt="" draggable={false} className="w-5 h-5 object-contain" />
      </div>
    </div>
  );
}

/** Real wrought-iron thorn brackets framing the desktop viewport corners */
export function CornerBranches() {
  return (
    <>
      <img
        src={UI_SPRITES.cornerTL}
        alt=""
        draggable={false}
        aria-hidden="true"
        className="fixed top-2 left-2 w-16 sm:w-24 md:w-28 pointer-events-none select-none opacity-65 z-0"
      />
      <img
        src={UI_SPRITES.cornerTR}
        alt=""
        draggable={false}
        aria-hidden="true"
        className="fixed top-2 right-2 w-16 sm:w-24 md:w-28 pointer-events-none select-none opacity-65 z-0"
      />
      <img
        src={UI_SPRITES.cornerThornBL}
        alt=""
        draggable={false}
        aria-hidden="true"
        className="fixed bottom-2 left-2 w-20 sm:w-28 md:w-32 pointer-events-none select-none opacity-60 z-0"
      />
      <img
        src={UI_SPRITES.cornerThornBR}
        alt=""
        draggable={false}
        aria-hidden="true"
        className="fixed bottom-2 right-2 w-20 sm:w-28 md:w-32 pointer-events-none select-none opacity-60 z-0"
      />
    </>
  );
}
