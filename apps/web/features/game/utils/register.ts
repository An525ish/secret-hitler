import type { PlayerView, Policy } from '@secret-hitler/core';
import type { Moment } from './moments.ts';
import { nameOf } from './view.ts';

/** The Assembly Register's front page for one enactment. Public log facts only. */
export type Register = {
  /** Typewriter line under the masthead. */
  dateline: string;
  /** Sentence case; the split-flap board sets it in capitals. */
  headline: string;
  /** Both tracks as they stood right after this enactment. */
  liberal: number;
  fascist: number;
};

const POLICY: Record<Policy, string> = { liberal: 'Liberal', fascist: 'Fascist' };

/**
 * Reads the log up to the enactment: the round is the count of elections so far, the government
 * is the last one voted in (a refused veto keeps it), and chaos names nobody.
 */
export function registerFor(
  game: PlayerView,
  moment: Extract<Moment, { kind: 'enact' }>,
): Register {
  const log = game.log.slice(0, moment.at + 1);
  const round = log.filter((e) => e.type === 'election').length;
  const enacted = log.filter((e) => e.type === 'policyEnacted');
  const policy = POLICY[moment.policy];
  const government = log.findLast((e) => e.type === 'election' && e.passed);

  let headline = `The house stalls. A ${policy} policy passes`;
  if (!moment.chaos && government?.type === 'election') {
    const president = nameOf(game, government.presidentId);
    headline = `${president} and ${nameOf(game, government.chancellorId)} enact a ${policy} policy`;
  }

  return {
    dateline: moment.chaos ? `Round ${round} · Three failed elections` : `Round ${round}`,
    headline,
    liberal: enacted.filter((e) => e.policy === 'liberal').length,
    fascist: enacted.filter((e) => e.policy === 'fascist').length,
  };
}
