import type { PlayerView } from '@secret-hitler/core';
import { Badge } from '@/shared/components/ui';
import { lastElection, nameOf } from '../../utils/view';

/** Every ballot from the last election, by name. Only exists once all votes are in. */
export function VoteReveal({ game }: { game: PlayerView }) {
  const election = lastElection(game);
  if (!election) return null;
  const ballots = Object.entries(election.votes);
  const ja = ballots.filter(([, v]) => v === 'ja').length;

  return (
    <section aria-label="Last vote" className="flex flex-col gap-2">
      <h2 className="font-display text-xl font-bold tracking-wide uppercase">
        {election.passed ? 'Elected' : 'Vote failed'}: {ja} Ja, {ballots.length - ja} Nein
      </h2>
      <ul className="flex flex-wrap gap-2">
        {ballots.map(([id, vote]) => (
          <li
            key={id}
            className="flex min-w-0 items-center gap-2 rounded-pill border border-ink-700 py-1 pr-1 pl-3"
          >
            <span className="truncate font-medium">{nameOf(game, id)}</span>
            <Badge kind={vote} />
          </li>
        ))}
      </ul>
    </section>
  );
}
