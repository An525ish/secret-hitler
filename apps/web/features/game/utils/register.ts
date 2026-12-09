import {
  FASCIST_POLICIES_TO_WIN,
  LIBERAL_POLICIES_TO_WIN,
  VETO_UNLOCK,
  type PlayerView,
  type Policy,
  type Power,
} from '@secret-hitler/core';
import type { Moment } from './moments.ts';
import { nameOf } from './view.ts';

/** What the enacted policy sets off, on its medallion: a power, chaos skipping it, or the win. */
export type RegisterNext = {
  insignia: Power | 'laurel';
  line: string;
  /** Chaos filled a power slot, so nobody uses it. */
  skipped: boolean;
};

/** The Assembly Register's proclamation for one enactment. Public log facts only. */
export type Register = {
  /** Engraved on the crown's plate. */
  kicker: string;
  /** One sentence naming who passed it. */
  headline: string;
  /** Elections held so far, failed ones included. */
  round: number;
  /** Both tracks as they stood right after this enactment. */
  liberal: number;
  fascist: number;
  /** This policy was the fifth Fascist one, so the veto just unlocked. */
  veto: boolean;
  next: RegisterNext | null;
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
 * is the last one voted in (a refused veto keeps it), and chaos names nobody and skips any power.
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
  const isFascist = moment.policy === 'fascist';
  const policy = POLICY[moment.policy];
  const elected = moment.chaos ? null : log.findLast((e) => e.type === 'election' && e.passed);
  const government = elected?.type === 'election' ? elected : null;
  const president = government && nameOf(game, government.presidentId);

  const headline = government
    ? `${president} and ${nameOf(game, government.chancellorId)} pass a ${policy} policy`
    : `The people pass a ${policy} policy`;

  let next: RegisterNext | null = null;
  const power = isFascist ? game.board.powers[fascist - 1] : null;
  if (isFascist ? fascist === FASCIST_POLICIES_TO_WIN : liberal === LIBERAL_POLICIES_TO_WIN) {
    next = { insignia: 'laurel', line: `${policy}s win`, skipped: false };
  } else if (power && president) {
    next = { insignia: power, line: POWER_LINE[power](president), skipped: false };
  } else if (power) {
    next = { insignia: power, line: 'Chaos skips the power', skipped: true };
  }

  return {
    kicker: moment.chaos ? 'Forced by chaos' : 'Policy enacted',
    headline,
    round,
    liberal,
    fascist,
    veto: isFascist && fascist === VETO_UNLOCK,
    next,
  };
}
