/**
 * Light tap feedback for counters and log actions (Android Chrome /
 * Capacitor WebView). Always guarded: iOS Safari has no Vibration API
 * and some browsers throw — a failed vibrate must never break a tap.
 */
export function tapHaptic(ms = 10): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms)
    }
  } catch {
    /* unsupported — ignore */
  }
}
