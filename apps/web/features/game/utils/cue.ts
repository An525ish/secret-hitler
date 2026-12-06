import { haptic, type HapticKind } from '@/shared/utils/haptics';
import { playSound, type SoundName } from '@/shared/utils/sound';
import { useIdentity } from '@/features/identity';
import type { MomentCue } from './moments';

/** `flap` is the Register's headline starting to tick, a sound with no buzz. */
type CueKind = MomentCue | 'turn' | 'flap';

const CUES: Record<CueKind, { haptic?: HapticKind; sound: SoundName }> = {
  turn: { haptic: 'turn', sound: 'turn' },
  vote: { haptic: 'tap', sound: 'flip' },
  enact: { haptic: 'alert', sound: 'enact' },
  chaos: { haptic: 'alert', sound: 'chaos' },
  flap: { sound: 'flap' },
  execution: { haptic: 'alert', sound: 'execution' },
  win: { haptic: 'confirm', sound: 'win' },
};

/** Buzz and (if switched on) play a sound. Reads the sound setting at call time. */
export function cue(kind: CueKind): void {
  const { haptic: buzz, sound } = CUES[kind];
  if (buzz) haptic(buzz);
  playSound(sound, useIdentity.getState().sound);
}
