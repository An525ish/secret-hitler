'use client';

import { SoundToggle } from '@/features/identity';

/** The landing's Sound button, with the music. The landing page itself is a server component. */
export function LandingSound() {
  return <SoundToggle music />;
}
