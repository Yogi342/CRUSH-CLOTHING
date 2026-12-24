declare global {
  interface Window {
    clarity?: ((command: string, ...args: unknown[]) => void) & {q?: unknown[]};
  }
}

/**
 * Fires a custom Microsoft Clarity smart event safely.
 * Queues cleanly if clarity.js is still downloading so early clicks/ATC never drop.
 */
export function trackClarityEvent(eventName: string): void {
  if (typeof window === 'undefined' || !eventName) return;
  try {
    window.clarity =
      window.clarity ||
      function (...args: unknown[]) {
        (window.clarity!.q = window.clarity!.q || []).push(args);
      };
    window.clarity('event', eventName);
  } catch {
    // Ignore analytics errors
  }
}

/**
 * Sets a custom Clarity session tag for filtering recordings (e.g. product, cart state).
 */
export function setClarityTag(key: string, value: string | string[]): void {
  if (typeof window === 'undefined' || !key) return;
  try {
    window.clarity =
      window.clarity ||
      function (...args: unknown[]) {
        (window.clarity!.q = window.clarity!.q || []).push(args);
      };
    window.clarity('set', key, value);
  } catch {
    // Ignore analytics errors
  }
}
