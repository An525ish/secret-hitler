import type { PlayerView } from '@secret-hitler/core';
import { InsigniaSvg } from '@/shared/components/art';
import { OfficeTag } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { emptyLogLine, logRounds, type LogRound } from '../../utils/log';
import { ClaimSlip } from './ClaimSlip';

/** One round: its number and President over a typed slip of what happened, oldest first. */
function Round({ round }: { round: LogRound }) {
  return (
    <li>
      <h3 className="mb-1.5 flex items-center gap-2 px-0.5 font-display text-[0.6875rem] font-bold tracking-[0.18em] text-brass uppercase">
        <span className="shrink-0">Round {round.number}</span>
        <span aria-hidden className="h-px min-w-3 flex-1 bg-brass/25" />
        {round.president && (
          <span className="flex min-w-0 items-center gap-1.5 tracking-normal normal-case">
            <OfficeTag office="president" />
            <span className="truncate font-sans text-xs font-semibold text-paper">
              {round.president}
            </span>
          </span>
        )}
      </h3>
      <ol className="flex flex-col gap-1 rounded-sm px-2.5 py-2 font-typewriter text-[0.8125rem]/5 surface-paper">
        {round.lines.map((line) => (
          <li
            key={line.key}
            className={cn(
              'border-l-[3px] py-0.5 pl-2',
              line.tone === 'liberal' && 'border-liberal-deep bg-liberal/15',
              line.tone === 'fascist' && 'border-fascist bg-fascist/15',
              !line.tone && 'border-ink-950/15',
            )}
          >
            {line.claim ? <ClaimSlip slip={line.claim} /> : line.text}
          </li>
        ))}
      </ol>
    </li>
  );
}

/**
 * The public history, grouped by round, newest at the bottom. Claims read as slips; every other
 * entry as a typed line. Before the first nomination, an engraved empty state says who moves.
 */
export function LogList({ game }: { game: PlayerView }) {
  const empty = emptyLogLine(game);
  if (empty) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
        <InsigniaSvg name="log" className="size-16 opacity-85" />
        <p className="max-w-64 text-sm/5 text-balance text-paper-muted">{empty}</p>
      </div>
    );
  }
  return (
    <ol className="flex flex-col gap-4">
      {logRounds(game).map((round) => (
        <Round key={round.key} round={round} />
      ))}
    </ol>
  );
}
