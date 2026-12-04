const PATTERNS = {
  tap: [10],
  turn: [30, 60, 30],
  confirm: [15, 40, 25],
  alert: [40, 60, 40, 60, 80],
} as const;

export type HapticKind = keyof typeof PATTERNS;

/** Best-effort vibration. iOS Safari has no Vibration API, so this silently does nothing there. */
export function haptic(
  kind: HapticKind,
  nav: { vibrate?: (pattern: number[]) => unknown } | undefined = globalThis.navigator,
): void {
  try {
    nav?.vibrate?.([...PATTERNS[kind]]);
  } catch {
    // Some browsers throw when vibrate is called without a user gesture.
  }
}
