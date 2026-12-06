'use client';

import { useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { music } from '@/shared/lib/music';
import { playSound } from '@/shared/utils/sound';
import { useIdentity, useIdentityHydrated } from '../stores/identityStore';

type Props = {
  /** Plays the background music while sound is on and this button is on screen. */
  music?: boolean;
};

/** Header switch for sound. Turning it on plays one blip, so you know it works. */
export function SoundToggle({ music: withMusic = false }: Props) {
  const hydrated = useIdentityHydrated();
  const on = useIdentity((s) => s.sound) && hydrated;
  const Icon = on ? Volume2 : VolumeX;

  useEffect(() => {
    if (!withMusic) return;
    if (!on) return music.stop();
    music.play();
    return music.release;
  }, [withMusic, on]);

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
