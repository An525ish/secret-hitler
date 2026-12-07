import type { PlayerView, Policy, Power } from '@secret-hitler/core';
import type { Moment } from './moments.ts';
import { nameOf } from './view.ts';

/** The Assembly Register's front page for one enactment. Public log facts only. */
export type Register = {
  /** The edition's number: policies enacted so far, this one included. */
  edition: number;
  /** Typewriter line under the masthead. */
  dateline: string;
  /** Sentence case; the split-flap board sets it in capitals. */
  headline: string;
  /** Both tracks as they stood right after this enactment. */
  liberal: number;
  fascist: number;
  /** The power this policy hands the President, and the line naming who must use it. */
  power: { name: Power; line: string } | null;
};

const POLICY: Record<Policy, string> = { liberal: 'Liberal', fascist: 'Fascist' };

const POWER_LINE: Record<Power, (president: string) => string> = {
  investigate: (p) => `${p} must investigate a player`,
  peek: (p) => `${p} sees the next three policies`,
  specialElection: (p) => `${p} must pick the next President`,
  execution: (p) => `${p} must execute a player`,
};

/**
 * Reads the log up to the enactment: the round is the count of elections so far, the government
 * is the last one voted in (a refused veto keeps it), and chaos names nobody and grants no power.
 * The power is the Fascist slot this policy filled, from the board every seat sees.
 */
export function registerFor(
  game: PlayerView,
  moment: Extract<Moment, { kind: 'enact' }>,
): Register {
  const log = game.log.slice(0, moment.at + 1);
  const round = log.filter((e) => e.type === 'election').length;
  const enacted = log.filter((e) => e.type === 'policyEnacted');
  const liberal = enacted.filter((e) => e.policy === 'liberal').length;
  const fascist = enacted.length - liberal;
  const policy = POLICY[moment.policy];
  const government = log.findLast((e) => e.type === 'election' && e.passed);

  let headline = `The people enact a ${policy} policy`;
  let power: Register['power'] = null;
  if (!moment.chaos && government?.type === 'election') {
    const president = nameOf(game, government.presidentId);
    headline = `${president} and ${nameOf(game, government.chancellorId)} enact a ${policy} policy`;
    const name = moment.policy === 'fascist' ? game.board.powers[fascist - 1] : null;
    if (name) power = { name, line: POWER_LINE[name](president) };
  }

  return {
    edition: enacted.length,
    dateline: moment.chaos ? `Round ${round} · Three failed elections` : `Round ${round}`,
    headline,
    liberal,
    fascist,
    power,
  };
}
