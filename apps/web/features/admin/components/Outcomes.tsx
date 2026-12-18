import type { WinReason } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { OUTCOME_LABEL } from '../utils/format';
import { CARD } from './Section';

const ORDER: { reason: WinReason; tone: string }[] = [
  { reason: 'liberalPolicies', tone: 'bg-liberal' },
  { reason: 'hitlerExecuted', tone: 'bg-liberal-deep' },
  { reason: 'fascistPolicies', tone: 'bg-fascist' },
  { reason: 'hitlerElected', tone: 'bg-fascist-deep' },
];

/** How finished games ended in the chosen range: one split bar, then the four counts. */
export function Outcomes({ outcomes }: { outcomes: Record<WinReason, number> | null }) {
  const total = outcomes ? Object.values(outcomes).reduce((a, b) => a + b, 0) : 0;
  return (
    <section className={cn(CARD, 'flex flex-col gap-4 p-4 lg:col-span-2')}>
      <h3 className="text-base font-semibold">How games ended</h3>
      {total === 0 ? (
        <p className="text-sm text-paper-muted">No finished games in this range yet.</p>
      ) : (
        <>
          <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-pill bg-ink-800">
            {ORDER.map(({ reason, tone }) => {
              const count = outcomes?.[reason] ?? 0;
              return count ? (
                <span
                  key={reason}
                  className={cn('h-full', tone)}
                  style={{ width: `${(count / total) * 100}%` }}
                />
              ) : null;
            })}
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {ORDER.map(({ reason, tone }) => {
              const count = outcomes?.[reason] ?? 0;
              return (
                <li
                  key={reason}
                  className="flex items-center justify-between gap-3 rounded-card bg-ink-800/60 px-3 py-2 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span aria-hidden className={cn('size-2.5 shrink-0 rounded-pill', tone)} />
                    <span className="truncate">{OUTCOME_LABEL[reason]}</span>
                  </span>
                  <span className="font-semibold tabular-nums">
                    {count}
                    <span className="ml-1 font-normal text-paper-muted">
                      {Math.round((count / total) * 100)}%
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
