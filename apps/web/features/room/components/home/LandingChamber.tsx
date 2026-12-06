'use client';

import { ViewTransition } from 'react';
import { Chamber } from '@/shared/components/art';
import { CHAMBER_TRANSITION } from '@/shared/utils/viewTransitions';
import { useIdentity, useIdentityHydrated } from '@/features/identity';
import { benchCast } from '../../utils/benchCast';

/** Benches besides yours: two neighbours and four each side of the horseshoe. */
const BENCHES = 10;
const EMPTY_PLATE = 'Your seat';

/** The landing chamber, seated from the profile the form is editing. */
export function LandingChamber({ className }: { className?: string }) {
  const hydrated = useIdentityHydrated();
  const name = useIdentity((s) => s.name);
  const avatar = useIdentity((s) => s.avatar);
  // Before hydration the persisted profile is unknown: benches as cast, and an empty seat.
  const yours = hydrated ? avatar : null;

  return (
    <ViewTransition {...CHAMBER_TRANSITION}>
      <Chamber
        benches={benchCast(yours, BENCHES).map((avatar) => ({ avatar }))}
        seat={{ avatar: yours, name: (hydrated && name.trim()) || EMPTY_PLATE }}
        className={className}
      />
    </ViewTransition>
  );
}
