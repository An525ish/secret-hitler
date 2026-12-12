import type { WinReason } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { OUTCOME_LABEL } from '../utils/format';

const ORDER: { reason: WinReason; tone: string }[] = [
  { reason: 'liberalPolicies', tone: 'bg-liberal' },
  { reason: 'hitlerExecuted', tone: 'bg-liberal' },
  { reason: 'fascistPolicies', tone: 'bg-fascist' },
  { reason: 'hitlerElected', tone: 'bg-fascist' },
];

/** How finished games ended in the chosen range. */
export function Outcomes({ outcomes }: { outcomes: Record<WinReason, number> | null }) {
  const total = outcomes ? Object.values(outcomes).reduce((a, b) => a + b, 0) : 0;
  return (
    <section className="flex flex-col gap-3 rounded-card bg-ink-900 p-4 ring-1 ring-brass/15 ring-inset">
      <h3 className="font-display text-lg font-bold tracking-wide uppercase">How games ended</h3>
      {total === 0 ? (
        <p className="text-sm text-paper-muted">No finished games in this range yet.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {ORDER.map(({ reason, tone }) => {
            const count = outcomes?.[reason] ?? 0;
            return (
              <li key={reason} className="flex flex-col gap-1">
                <span className="flex justify-between text-sm">
                  <span>{OUTCOME_LABEL[reason]}</span>
                  <span className="text-paper-muted tabular-nums">{count}</span>
                </span>
                <span aria-hidden className="h-2 overflow-hidden rounded-pill bg-ink-800">
                  <span
                    className={cn('block h-full rounded-pill', tone)}
                    style={{ width: `${(count / total) * 100}%` }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
