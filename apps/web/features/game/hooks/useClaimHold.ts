'use client';

import { useEffect, useState } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { lastOwnClaim } from '../utils/claims';

/** How long a claim the server took stays stamped before its tiles go. */
const CLAIMED_MS = 700;

/**
 * The log index of the claim you just made, for `CLAIMED_MS` after it lands in the view, else
 * null. `Game` keeps the claims on screen that long so the "Claimed" stamp is seen; the view
 * itself is never held back. Starts at the newest claim, so a refresh holds nothing.
 */
export function useClaimHold(game: PlayerView): number | null {
  const latest = lastOwnClaim(game);
  const [seen, setSeen] = useState(latest);
  const [held, setHeld] = useState<number | null>(null);

  if (latest !== seen) {
    setSeen(latest);
    setHeld(latest > seen ? latest : null);
  }

  useEffect(() => {
    if (held === null) return;
    const timer = setTimeout(() => setHeld(null), CLAIMED_MS);
    return () => clearTimeout(timer);
  }, [held]);

  return held;
}
