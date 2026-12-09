import { useId, type CSSProperties } from 'react';
import type { Party, Power } from '@secret-hitler/core';
import { FASCIST_POLICIES_TO_WIN, LIBERAL_POLICIES_TO_WIN, VETO_UNLOCK } from '@secret-hitler/core';
import {
  InsigniaDefs,
  InsigniaSvg,
  PolicyArtDefs,
  PolicyFaceSvg,
  WaxSeal,
} from '@/shared/components/art';
import { cn } from '@/shared/utils/cn';

export const TRACK_TOTAL: Record<Party, number> = {
  liberal: LIBERAL_POLICIES_TO_WIN,
  fascist: FASCIST_POLICIES_TO_WIN,
};

type Props = {
  party: Party;
  /** Policies on this track right after the enactment; the last one is new. */
  count: number;
  powers: readonly (Power | null)[];
  /** This enactment unlocked the veto, so its seal presses in with the new well. */
  vetoNow: boolean;
  /** When the new well stamps, in ms from the panel landing. */
  stampAt: number;
};

/** The veto's wax seal, as the rails press it on the fifth well. */
function VetoSeal({ className, style }: { className?: string; style?: CSSProperties }) {
  const p = `veto-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg aria-hidden focusable="false" viewBox="-5 -5 10 10" className={className} style={style}>
      <PolicyArtDefs p={p} />
      <InsigniaDefs p={p} names={[]} />
      <WaxSeal p={p} x={0} y={0} />
    </svg>
  );
}

/**
 * The enacted policy's own track, engraved into the lacquer: one well per policy, a power's
 * insignia in each empty Fascist well, the laurel in the last, ringed in brass. The new policy
 * stamps into its well once; the veto seal sits on the fifth Fascist well once it is unlocked.
 * Size the wells with `--well` on a parent.
 */
export function RegisterTrack({ party, count, powers, vetoNow, stampAt }: Props) {
  const total = TRACK_TOTAL[party];
  const at = { '--at': `${stampAt}ms` } as CSSProperties;
  return (
    <ol aria-hidden className="flex justify-center gap-[calc(var(--well)*0.18)]">
      {Array.from({ length: total }, (_, i) => {
        const power = party === 'fascist' ? (powers[i] ?? null) : null;
        const insignia = i === total - 1 ? 'laurel' : power;
        const fresh = i === count - 1;
        return (
          <li
            key={i}
            className={cn(
              'relative grid aspect-5/7 w-(--well) shrink-0 place-items-center board-slot',
              i === total - 1 && 'outline-1 outline-offset-2 outline-brass/70',
            )}
          >
            {i < count ? (
              <span style={at} className={cn('absolute inset-0.5', fresh && 'register-stamp')}>
                <PolicyFaceSvg policy={party} className="size-full rounded-[0.15rem]" />
              </span>
            ) : (
              insignia && <InsigniaSvg name={insignia} className="aspect-square w-4/5" />
            )}
            {party === 'fascist' && i === VETO_UNLOCK - 1 && count >= VETO_UNLOCK && (
              <VetoSeal
                style={{ '--at': `${stampAt + 260}ms` } as CSSProperties}
                className={cn(
                  'absolute -right-[22%] -bottom-[16%] w-[62%]',
                  vetoNow && 'register-stamp',
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
