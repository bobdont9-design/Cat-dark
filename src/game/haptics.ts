/**
 * Lightweight, safe haptic vibration helper for mobile browsers (Android Chrome / Samsung Internet).
 * Silently no-ops on devices or browsers without Vibration API support.
 */
export function triggerHaptic(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore vibration denial or unsupported runtime
  }
}

export const HAPTICS = {
  pick: 10,
  place: 18,
  clear: [22, 28, 34] as number[],
  sealBreak: [28, 24, 42] as number[],
  invalid: [38, 24, 38] as number[],
  lifeShatter: [55, 36, 75] as number[],
  victory: [24, 28, 24, 28, 56] as number[],
  gameOver: [60, 40, 90] as number[],
};
