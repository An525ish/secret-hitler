import type { Policy, Vote } from '@secret-hitler/core';
import { PolicyCard } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import type { Tally } from '../../utils/playerRecord';
import { BallotFace } from '../closeups/Ballot';
import type { RecordLine } from '../../utils/recordCards';

/** A record line as text, the other players' names lit in brass. */
export function Line({ line, className }: { line: RecordLine; className?: string }) {
  return (
    <span className={cn('min-w-0', className)}>
      {line.parts.map((part, i) =>
        part.name ? (
          <span key={i} className="font-semibold text-brass">
            {part.text}
          </span>
        ) : (
          part.text
        ),
      )}
    </span>
  );
}

/** The round's number struck on a brass coin; a slim round gets a dark one. Art: the heading says it. */
export function Roundel({ round, slim = false }: { round: number; slim?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-full font-display leading-none font-black tabular-nums',
        slim
          ? 'size-6 border border-brass/45 bg-ink-950 text-[0.6875rem] text-brass'
          : 'size-8 text-sm text-ink-950 shadow-card ring-1 ring-ink-950 foil-surface',
      )}
    >
      {round}
    </span>
  );
}

const SLIP = {
  sm: 'h-3.5 w-5.5',
  md: 'h-5 w-8',
} as const;

/** A cast ballot in miniature: the vote tray's cream Ja! or charcoal Nein slip. */
export function MiniBallot({ vote, size = 'md' }: { vote: Vote; size?: keyof typeof SLIP }) {
  return (
    <span aria-hidden className={cn('inline-block shrink-0 [container-type:size]', SLIP[size])}>
      <BallotFace vote={vote} mini />
    </span>
  );
}

/** The division as lamps: one lit per Ja!, one dark per Nein. The result line says the count. */
export function TallyPips({ tally }: { tally: Tally }) {
  const pips = [
    ...Array.from({ length: tally.ja }, () => true),
    ...Array.from({ length: tally.nein }, () => false),
  ];
  return (
    <span aria-hidden className="flex shrink-0 items-center gap-0.5">
      {pips.map((ja, i) => (
        <span
          key={i}
          className={cn(
            'size-1.5 rounded-full',
            ja ? 'bg-paper' : 'border border-paper-muted/60',
            i === tally.ja && 'ml-1',
          )}
        />
      ))}
    </span>
  );
}

/** A claimed hand fanned like the claim slip: mini policy faces, Liberals first. */
export function HandFan({ hand }: { hand: readonly Policy[] }) {
  return (
    <span aria-hidden className="flex shrink-0 items-center">
      {hand.map((policy, i) => (
        <PolicyCard
          key={i}
          policy={policy}
          size="xs"
          className={cn(i > 0 && '-ml-1.5', i % 2 === 1 ? 'rotate-3' : '-rotate-2')}
        />
      ))}
    </span>
  );
}
