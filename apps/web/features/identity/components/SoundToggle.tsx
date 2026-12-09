'use client';

import { useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { music } from '@/shared/lib/music';
import { cn } from '@/shared/utils/cn';
import { playSound } from '@/shared/utils/sound';
import { useIdentity, useIdentityHydrated } from '../stores/identityStore';

type Props = {
  /** Plays the background music while sound is on and this button is on screen. */
  music?: boolean;
  /** A full-width menu row: the icon, "Sound", On or Off, and a sliding switch. */
  row?: boolean;
  /** The row's own look, from the menu that holds it. */
  className?: string;
};

/** Header switch for sound. Turning it on plays one blip, so you know it works. */
export function SoundToggle({ music: withMusic = false, row = false, className }: Props) {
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
      className={cn(
        'group/sound',
        row
          ? className
          : 'grid size-11 shrink-0 place-items-center rounded-pill text-paper-muted transition-transform duration-150 hover:bg-ink-800 hover:text-paper active:scale-97 aria-pressed:text-brass',
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0 group-aria-pressed/sound:text-brass" />
      {row && (
        <>
          <span aria-hidden className="flex-1 text-left">
            Sound
          </span>
          <span aria-hidden className="text-sm text-paper-muted">
            {on ? 'On' : 'Off'}
          </span>
          <span
            aria-hidden
            className="relative h-6 w-10 shrink-0 rounded-pill bg-ink-950 shadow-[inset_0_1px_2px_var(--color-ink-950)] ring-1 ring-brass/30 group-aria-pressed/sound:bg-brass-strong/70"
          >
            <span className="absolute top-0.5 left-0.5 size-5 rounded-pill bg-paper-muted shadow-card transition-[translate] duration-200 ease-spring group-aria-pressed/sound:translate-x-4 group-aria-pressed/sound:bg-brass" />
          </span>
        </>
      )}
    </button>
  );
}
