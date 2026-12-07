import type { CSSProperties } from 'react';
import type { Party, Policy, Power } from '@secret-hitler/core';
import { FASCIST_POLICIES_TO_WIN, LIBERAL_POLICIES_TO_WIN, VETO_UNLOCK } from '@secret-hitler/core';
import { InsigniaSvg, PolicyFaceSvg } from '@/shared/components/art';
import { POWER_META, ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';

type Props = {
  liberal: number;
  fascist: number;
  /** The policy this page reports: its slot is the one that stamps in. */
  policy: Policy;
  powers: readonly (Power | null)[];
  /** When the new slot stamps, in ms from the page landing. */
  stampAt: number;
};

const TOTAL: Record<Party, number> = {
  liberal: LIBERAL_POLICIES_TO_WIN,
  fascist: FASCIST_POLICIES_TO_WIN,
};

const EMBLEM: Record<Party, string> = { liberal: 'text-liberal', fascist: 'text-fascist' };

function Half({
  party,
  count,
  fresh,
  powers,
  stampAt,
}: {
  party: Party;
  count: number;
  fresh: boolean;
  powers: readonly (Power | null)[];
  stampAt: number;
}) {
  const total = TOTAL[party];
  const { label, icon: Icon } = ROLE_META[party];
  const veto = party === 'fascist' && count >= VETO_UNLOCK;
  return (
    <section
      aria-label={`${label} track: ${count} of ${total} policies${veto ? ', veto unlocked' : ''}`}
      className="min-w-0"
    >
      <p
        aria-hidden
        className="mb-1 hidden items-center gap-1.5 font-display text-xs font-black tracking-[0.18em] uppercase @md:flex"
      >
        <Icon className={cn('size-3.5 shrink-0', EMBLEM[party])} />
        <span className="truncate foil">{label}</span>
        {veto && <span className="ml-auto tracking-wider text-brass">Veto</span>}
        <span className={cn('text-paper-muted', !veto && 'ml-auto')}>
          {count}/{total}
        </span>
      </p>
      <ol
        aria-hidden
        className="grid gap-[clamp(0.125rem,1cqi,0.375rem)]"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }, (_, i) => {
          const power = party === 'fascist' ? (powers[i] ?? null) : null;
          const insignia = power ?? (i === total - 1 ? 'laurel' : null);
          return (
            <li
              key={i}
              title={power ? POWER_META[power].label : undefined}
              className={cn(
                'relative grid aspect-5/7 place-items-center board-slot',
                i === total - 1 && 'outline-1 outline-offset-1 outline-brass/70',
              )}
            >
              {i < count ? (
                <span
                  style={{ '--at': `${stampAt}ms` } as CSSProperties}
                  className={cn('absolute inset-0', fresh && i === count - 1 && 'register-stamp')}
                >
                  <PolicyFaceSvg policy={party} className="size-full rounded-[0.2rem]" />
                </span>
              ) : (
                insignia && <InsigniaSvg name={insignia} className="aspect-square w-4/5" />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/**
 * Both tracks as they stand after this page's policy, on one slim brass strip: Liberal's five
 * wells and Fascist's six side by side at the same well size, the new one stamping in. Names
 * and counts show once the strip has room; the sections carry them for screen readers.
 */
export function RegisterTracks({ liberal, fascist, policy, powers, stampAt }: Props) {
  return (
    <div className="grid w-full max-w-[30rem] shrink-0 grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-[clamp(0.5rem,3cqi,1rem)] self-center p-[clamp(0.375rem,1.6cqi,0.625rem)] brass-board @container">
      <Half
        party="liberal"
        count={liberal}
        fresh={policy === 'liberal'}
        powers={powers}
        stampAt={stampAt}
      />
      <Half
        party="fascist"
        count={fascist}
        fresh={policy === 'fascist'}
        powers={powers}
        stampAt={stampAt}
      />
    </div>
  );
}
