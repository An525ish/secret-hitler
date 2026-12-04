import { haptic, type HapticKind } from '@/shared/utils/haptics';
import { playSound, type SoundName } from '@/shared/utils/sound';
import { useIdentity } from '@/features/identity';
import type { MomentKind } from './moments';

type CueKind = MomentKind | 'turn';

const CUES: Record<CueKind, { haptic: HapticKind; sound: SoundName }> = {
  turn: { haptic: 'turn', sound: 'turn' },
  vote: { haptic: 'tap', sound: 'flip' },
  enact: { haptic: 'alert', sound: 'enact' },
  execution: { haptic: 'alert', sound: 'execution' },
  win: { haptic: 'confirm', sound: 'win' },
};

/** Buzz and (if switched on) play a sound. Reads the sound setting at call time. */
export function cue(kind: CueKind): void {
  haptic(CUES[kind].haptic);
  playSound(CUES[kind].sound, useIdentity.getState().sound);
}
