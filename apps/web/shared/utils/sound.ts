/** Original 8-bit blips in `public/sounds/`, synthesized for this project (a few KB each). */
export const SOUNDS = ['turn', 'flip', 'enact', 'chaos', 'flap', 'execution', 'win'] as const;

export type SoundName = (typeof SOUNDS)[number];

/** `null` means no navigator at all (server render). */
type Nav = { userActivation?: { hasBeenActive: boolean } } | null;

/**
 * Only when the player switched sound on, and only after they've touched the page:
 * a refresh with sound on stays silent until the first tap. Browsers without
 * `userActivation` enforce the same thing themselves by rejecting `play()`.
 */
export function canPlaySound(enabled: boolean, nav: Nav = globalThis.navigator ?? null): boolean {
  if (!enabled || !nav) return false;
  return nav.userActivation?.hasBeenActive ?? true;
}

export function playSound(
  name: SoundName,
  enabled: boolean,
  nav: Nav = globalThis.navigator ?? null,
  createAudio: (src: string) => { volume: number; play(): Promise<void> } = (src) => new Audio(src),
): void {
  if (!canPlaySound(enabled, nav)) return;
  const audio = createAudio(`/sounds/${name}.wav`);
  audio.volume = 0.6;
  audio.play().catch(() => {});
}
