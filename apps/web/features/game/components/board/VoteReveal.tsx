import type { PlayerView } from '@secret-hitler/core';
import { BALLOT_LABEL } from '../../utils/primary';
import { lastElection, nameOf } from '../../utils/view';

/**
 * The last election in one line, for the TV's bottom bar. The ballots lie face up at the seats,
 * so who voted what is only spelled out for screen readers.
 */
export function VoteReveal({ game }: { game: PlayerView }) {
  const election = lastElection(game);
  if (!election) return null;
  const ballots = Object.entries(election.votes);
  const ja = ballots.filter(([, v]) => v === 'ja').length;

  return (
    <section aria-label="Last vote" className="min-w-0">
      <p className="truncate font-display text-[clamp(1.25rem,3cqh,2.25rem)] leading-none font-bold tracking-wide uppercase">
        {election.passed ? 'Elected' : 'Vote failed'}: {ja} Ja, {ballots.length - ja} Nein
      </p>
      <ul className="sr-only">
        {ballots.map(([id, vote]) => (
          <li key={id}>
            {nameOf(game, id)} voted {BALLOT_LABEL[vote]}
          </li>
        ))}
      </ul>
    </section>
  );
}
