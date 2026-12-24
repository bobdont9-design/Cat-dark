/** Crimson-gold paw life emblem used in the top HUD bar */
export function LifePawIcon({ filled, className = 'w-6 h-6' }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <ellipse
        cx="14"
        cy="18.2"
        rx="5.6"
        ry="4.4"
        fill={filled ? '#c95c68' : '#262933'}
        stroke={filled ? '#f4b5a8' : '#4a4e5c'}
        strokeWidth="1.4"
      />
      <ellipse
        cx="7.8"
        cy="11.2"
        rx="2.1"
        ry="2.9"
        transform="rotate(-18 7.8 11.2)"
        fill={filled ? '#d46a76' : '#262933'}
        stroke={filled ? '#f4b5a8' : '#4a4e5c'}
        strokeWidth="1.2"
      />
      <ellipse
        cx="11.8"
        cy="8.3"
        rx="2"
        ry="2.7"
        transform="rotate(-6 11.8 8.3)"
        fill={filled ? '#d46a76' : '#262933'}
        stroke={filled ? '#f4b5a8' : '#4a4e5c'}
        strokeWidth="1.2"
      />
      <ellipse
        cx="16.2"
        cy="8.3"
        rx="2"
        ry="2.7"
        transform="rotate(6 16.2 8.3)"
        fill={filled ? '#d46a76' : '#262933'}
        stroke={filled ? '#f4b5a8' : '#4a4e5c'}
        strokeWidth="1.2"
      />
      <ellipse
        cx="20.2"
        cy="11.2"
        rx="2.1"
        ry="2.9"
        transform="rotate(18 20.2 11.2)"
        fill={filled ? '#d46a76' : '#262933'}
        stroke={filled ? '#f4b5a8' : '#4a4e5c'}
        strokeWidth="1.2"
      />
    </svg>
  );
}

/** Carved lantern icon for the Hint action button */
export function LanternHintIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M9 3h6M10 3v2h4V3" stroke="#d9b26f" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M8 7h8l1.4 3.5-1.4 8.5H8L6.6 10.5 8 7z"
        fill="rgba(232,175,78,0.22)"
        stroke="#e6c484"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M12 10.5c1.5 1.8 1.8 3.6 0 5-1.8-1.4-1.5-3.2 0-5z" fill="#ffcf70" />
      <path d="M7 20.5h10" stroke="#c49b5c" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** Gothic wrought-iron gear icon for Settings / Pause */
export function GearIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3l1.6 2.1 2.6-.2.8 2.5 2.4 1.1-.5 2.6 1.5 2.1-1.5 2.1.5 2.6-2.4 1.1-.8 2.5-2.6-.2L12 21l-1.6-2.1-2.6.2-.8-2.5-2.4-1.1.5-2.6L3.6 12l1.5-2.1-.5-2.6 2.4-1.1.8-2.5 2.6.2L12 3z"
        fill="rgba(202,162,102,0.16)"
        stroke="#d8ba84"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3.4" fill="#181b22" stroke="#d8ba84" strokeWidth="1.6" />
    </svg>
  );
}

/** Sound toggle bell icon */
export function SoundIcon({ muted, className = 'w-5 h-5' }: { muted: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 9.5h3.5L13 5.5v13l-4.5-4H5v-5z"
        fill={muted ? 'rgba(130,136,152,0.2)' : 'rgba(216,178,108,0.22)'}
        stroke={muted ? '#828898' : '#e0c082'}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {muted ? (
        <path d="M16.5 9.5l4 5m0-5l-4 5" stroke="#c96868" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <>
          <path d="M16.2 9.2a4.2 4.2 0 0 1 0 5.6" stroke="#e0c082" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M18.8 6.8a7.4 7.4 0 0 1 0 10.4" stroke="#b89458" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** Fullscreen expand / collapse icon in matching antique brass */
export function FullscreenIcon({
  active,
  className = 'w-5 h-5',
}: {
  active: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {active ? (
        <>
          <path d="M9 4v5H4" stroke="#e0c082" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15 4v5h5" stroke="#e0c082" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 15h5v5" stroke="#e0c082" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 15h-5v5" stroke="#e0c082" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M4 9V4h5" stroke="#e0c082" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 9V4h-5" stroke="#e0c082" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 15v5h5" stroke="#e0c082" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 15v5h-5" stroke="#e0c082" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

/** Whisker-like gothic scroll flanking the progress bar */
export function WhiskerOrnament({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      viewBox="0 0 64 32"
      fill="none"
      aria-hidden="true"
      className={`w-10 sm:w-14 h-6 shrink-0 text-[#8a6d49]/65 ${side === 'right' ? '-scale-x-100' : ''}`}
    >
      <path d="M4 6c20 2 38 4 56 8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M10 16c18 0 34 0 50 1" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M4 26c20-2 38-4 56-7" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}
