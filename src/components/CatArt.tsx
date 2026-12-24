import { CAT_PALETTES, type CatColor, type CatFaceVariant } from '../game/types';

/** Faint carved paw glyph recessed into empty slate board tiles */
export function SlatePawGlyph({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <ellipse cx="18" cy="23.5" rx="7.2" ry="5.6" fill="currentColor" />
      <ellipse cx="10.2" cy="14.5" rx="2.7" ry="3.6" transform="rotate(-18 10.2 14.5)" fill="currentColor" />
      <ellipse cx="15.2" cy="10.6" rx="2.5" ry="3.5" transform="rotate(-6 15.2 10.6)" fill="currentColor" />
      <ellipse cx="21" cy="10.6" rx="2.5" ry="3.5" transform="rotate(6 21 10.6)" fill="currentColor" />
      <ellipse cx="25.8" cy="14.5" rx="2.7" ry="3.6" transform="rotate(18 25.8 14.5)" fill="currentColor" />
    </svg>
  );
}

/** Stained-glass gothic cat face matched to each block color */
export function GothicCatFace({
  color,
  variant,
  className = 'w-full h-full',
}: {
  color: CatColor;
  variant: CatFaceVariant;
  className?: string;
}) {
  const pal = CAT_PALETTES[color];

  if (variant === 'sleepy') {
    return (
      <svg viewBox="0 0 64 56" fill="none" className={className} aria-hidden="true">
        {/* Curled sleeping cat body */}
        <path
          d="M11 40c0-10 9-17 22-17 11 0 21 5 21 15 0 7-6 11-16 11H21c-6 0-10-4-10-9z"
          fill="rgba(255,255,255,0.14)"
          stroke={pal.ink}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Ears */}
        <path
          d="M16 26l-2-10 9 6m11 0l9-6-1 11"
          fill="rgba(255,255,255,0.14)"
          stroke={pal.ink}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Closed moon eyes */}
        <path d="M19 32c2 2.4 5 2.4 7 0" stroke={pal.ink} strokeWidth="2.3" strokeLinecap="round" />
        <path d="M31 32c2 2.4 5 2.4 7 0" stroke={pal.ink} strokeWidth="2.3" strokeLinecap="round" />
        {/* Tiny nose & whiskers */}
        <circle cx="28.5" cy="36" r="1.7" fill={pal.ink} />
        <path d="M14 35h-5M15 38l-5 1.5M42 35h5M41 38l5 1.5" stroke={pal.ink} strokeWidth="1.6" strokeLinecap="round" />
        {/* Tail tip curled in front */}
        <path
          d="M44 47c6 0 11-2 11-7 0-3-3-5-6-3"
          stroke={pal.ink}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 56" fill="none" className={className} aria-hidden="true">
      {/* Head with gothic pointed ears */}
      <path
        d="M13 28L11 10l13 10h16l13-10-2 18c1.5 11.5-6.5 21-19 21S11.5 39.5 13 28z"
        fill={variant === 'stitched' ? 'rgba(255,232,238,0.22)' : 'rgba(255,244,218,0.18)'}
        stroke={pal.ink}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Inner ears */}
      <path d="M15.5 16l6 4.5-6.5 3zM48.5 16l-6 4.5 6.5 3z" fill={pal.ink} opacity="0.28" />
      {/* Forehead markings */}
      <path
        d="M32 20v5.5M27.5 21l1 4M36.5 21l-1 4"
        stroke={pal.ink}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Eyes by variant */}
      {variant === 'lantern' && (
        <>
          <ellipse cx="23.5" cy="30" rx="3.4" ry="3.8" fill={pal.eye} stroke={pal.ink} strokeWidth="2" />
          <ellipse cx="40.5" cy="30" rx="3.4" ry="3.8" fill={pal.eye} stroke={pal.ink} strokeWidth="2" />
          <ellipse cx="23.5" cy="30" rx="1.2" ry="2.8" fill={pal.ink} />
          <ellipse cx="40.5" cy="30" rx="1.2" ry="2.8" fill={pal.ink} />
        </>
      )}
      {variant === 'grin' && (
        <>
          <path d="M19 29l6 2-5 2.5" stroke={pal.ink} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M45 29l-6 2 5 2.5" stroke={pal.ink} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {variant === 'stitched' && (
        <>
          <path d="M19.5 31c2-3.2 5.5-3.2 7.5 0" stroke={pal.ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M37 31c2-3.2 5.5-3.2 7.5 0" stroke={pal.ink} strokeWidth="2.4" strokeLinecap="round" />
          {/* Little gothic stitch mark */}
          <path d="M19 39l3-1.5M20 36.5l1 4" stroke={pal.ink} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        </>
      )}
      {variant === 'owl' && (
        <>
          <circle cx="24" cy="30" r="4" fill={pal.eye} stroke={pal.ink} strokeWidth="2" />
          <circle cx="40" cy="30" r="4" fill={pal.eye} stroke={pal.ink} strokeWidth="2" />
          <circle cx="24" cy="30" r="1.8" fill={pal.ink} />
          <circle cx="40" cy="30" r="1.8" fill={pal.ink} />
        </>
      )}
      {variant === 'smirk' && (
        <>
          <path d="M20 29.5l7 1.2" stroke={pal.ink} strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="40.5" cy="30" rx="3.2" ry="3.4" fill={pal.eye} stroke={pal.ink} strokeWidth="2" />
          <ellipse cx="40.5" cy="30" rx="1.1" ry="2.4" fill={pal.ink} />
        </>
      )}

      {/* Nose */}
      <path d="M29.6 35.4h4.8L32 38.2z" fill={pal.ink} />

      {/* Mouth */}
      {variant === 'grin' ? (
        <path
          d="M25 39.5c2 4 12 4 14 0M28 40l1 2.2M36 40l-1 2.2"
          stroke={pal.ink}
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M27.5 39.5c1.5 2 3.2 1.8 4.5-0.6 1.3 2.4 3 2.6 4.5 0.6"
          stroke={pal.ink}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Whiskers */}
      <path
        d="M12.5 33.5h-5M13 37.5l-5 1.5M51.5 33.5h5M51 37.5l5 1.5"
        stroke={pal.ink}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Curled gothic tail motif for single-cell or corner tiles */
export function CatTailGlyph({ color, className = 'w-full h-full' }: { color: CatColor; className?: string }) {
  const pal = CAT_PALETTES[color];
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M21 43c-3-8 10-12 9-20-1-7-9-9-8-14 0.5-3 5-4 8-2"
        stroke={pal.ink}
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <path
        d="M21 43c-3-8 10-12 9-20-1-7-9-9-8-14 0.5-3 5-4 8-2"
        stroke={pal.border}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Tail stripes */}
      <path d="M24 27l5-1M24 19l5-2M20 35l4 1" stroke={pal.ink} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Crisp dark-stained paw motif inside colored cat blocks */
export function BlockPawGlyph({ color, className = 'w-3/5 h-3/5' }: { color: CatColor; className?: string }) {
  const pal = CAT_PALETTES[color];
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <ellipse cx="18" cy="23.5" rx="7.2" ry="5.5" fill={pal.ink} opacity="0.72" />
      <ellipse cx="10.2" cy="14.5" rx="2.6" ry="3.5" transform="rotate(-18 10.2 14.5)" fill={pal.ink} opacity="0.72" />
      <ellipse cx="15.2" cy="10.6" rx="2.4" ry="3.4" transform="rotate(-6 15.2 10.6)" fill={pal.ink} opacity="0.72" />
      <ellipse cx="21" cy="10.6" rx="2.4" ry="3.4" transform="rotate(6 21 10.6)" fill={pal.ink} opacity="0.72" />
      <ellipse cx="25.8" cy="14.5" rx="2.6" ry="3.5" transform="rotate(18 25.8 14.5)" fill={pal.ink} opacity="0.72" />
      <ellipse cx="18" cy="23.5" rx="4.2" ry="3" fill={pal.eye} opacity="0.24" />
    </svg>
  );
}

/** Miniature cat head icon stamped inside numbered Seal tiles */
export function MiniSealCat({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 12L4 3l7 5h6l7-5-1 9c0.8 5.5-3.2 9.5-9 9.5S4.2 17.5 5 12z"
        fill="#2b1b16"
        stroke="#c9a875"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10.5" cy="12.5" r="1.4" fill="#f0c875" />
      <circle cx="17.5" cy="12.5" r="1.4" fill="#f0c875" />
      <path d="M12.5 16h3l-1.5 1.6z" fill="#c9a875" />
    </svg>
  );
}
