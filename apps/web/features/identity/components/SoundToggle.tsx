'use client';

import { Volume2, VolumeX } from 'lucide-react';
import { playSound } from '@/shared/utils/sound';
import { useIdentity } from '../stores/identityStore';

/** Header switch for sound effects. Turning it on plays one blip, so you know it works. */
export function SoundToggle() {
  const on = useIdentity((s) => s.sound);
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Sound"
      onClick={() => {
        useIdentity.getState().setSound(!on);
        playSound('turn', !on);
      }}
      className="grid size-11 shrink-0 place-items-center rounded-pill text-paper-muted transition-[transform,color] duration-150 hover:bg-ink-800 hover:text-paper active:scale-97 aria-pressed:text-brass"
    >
      <Icon aria-hidden className="size-5" />
    </button>
  );
}
