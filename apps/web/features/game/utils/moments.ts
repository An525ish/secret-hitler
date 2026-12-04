import type { LogEntry, Party, PlayerId, Policy, Vote, WinReason } from '@secret-hitler/core';

/** A staged full-screen beat. `at` is the log index it came from, so it plays exactly once. */
export type Moment =
  | { kind: 'vote'; at: number; votes: Record<PlayerId, Vote>; passed: boolean }
  | { kind: 'enact'; at: number; policy: Policy; chaos: boolean }
  | { kind: 'execution'; at: number; targetId: PlayerId }
  | { kind: 'win'; at: number; winner: Party; reason: WinReason };

export type MomentKind = Moment['kind'];

/** Long enough to read the result aloud at the table (4 to 5 s). Every one can be tapped away. */
export const MOMENT_MS: Record<MomentKind, number> = {
  vote: 4500,
  enact: 4500,
  execution: 4500,
  win: 5000,
};

/**
 * Big moments in the server's log from index `from` on, oldest first. If `from` is past the
 * end, a new game has started with a shorter log, so read it from the top.
 */
export function momentsSince(log: readonly LogEntry[], from: number): Moment[] {
  const start = from > log.length ? 0 : from;
  return log.slice(start).flatMap((entry, i): Moment[] => {
    const at = start + i;
    switch (entry.type) {
      case 'election':
        return [{ kind: 'vote', at, votes: entry.votes, passed: entry.passed }];
      case 'policyEnacted':
        return [{ kind: 'enact', at, policy: entry.policy, chaos: entry.chaos }];
      case 'executed':
        return [{ kind: 'execution', at, targetId: entry.targetId }];
      case 'gameOver':
        return [{ kind: 'win', at, winner: entry.winner, reason: entry.reason }];
      default:
        return [];
    }
  });
}
