import type {
  LobbySeat,
  LogEntry,
  Party,
  PlayerId,
  PlayerView,
  Policy,
  Vote,
  WinReason,
} from '@secret-hitler/core';
import type { Grade, ShotTarget, Tier } from './camera.ts';

/** A staged full-screen beat. `at` is the log index it came from, so it plays exactly once. */
export type Moment =
  | { kind: 'vote'; at: number; votes: Record<PlayerId, Vote>; passed: boolean }
  | { kind: 'enact'; at: number; policy: Policy; chaos: boolean }
  | { kind: 'execution'; at: number; targetId: PlayerId }
  | { kind: 'win'; at: number; winner: Party; reason: WinReason };

export type MomentKind = Moment['kind'];

/** The cue a moment opens with: its kind, except a chaos enactment, which nobody enacted. */
export type MomentCue = MomentKind | 'chaos';

export function momentCue(moment: Moment): MomentCue {
  return moment.kind === 'enact' && moment.chaos ? 'chaos' : moment.kind;
}

/**
 * Long enough to read the result aloud at the table (4 to 5 s). Every one can be tapped away.
 * The win (`null`) names both teams, so it stays until someone continues.
 */
export const MOMENT_MS: Record<MomentKind, number | null> = {
  vote: 4500,
  enact: 4500,
  execution: 4500,
  win: null,
};

/** Where a moment points the camera. `subject` is the player it is about (the executed one). */
type MomentTarget = Extract<ShotTarget, { kind: 'wide' | 'deck' | 'crane' }> | { kind: 'subject' };

/** The stage under a moment. `caption` swaps only the turn banner's line, so the table shows. */
export type MomentStage = {
  target: MomentTarget;
  zoom: number;
  cover: 'full' | 'caption';
  grade: Grade;
};

export const MOMENT_STAGE: Record<MomentKind, MomentStage> = {
  vote: { target: { kind: 'wide' }, zoom: 1, cover: 'caption', grade: 'none' },
  enact: { target: { kind: 'wide' }, zoom: 1, cover: 'full', grade: 'none' },
  execution: { target: { kind: 'subject' }, zoom: 1.4, cover: 'full', grade: 'execution' },
  win: { target: { kind: 'crane' }, zoom: 0.94, cover: 'full', grade: 'none' },
};

export type MomentPosterProps = {
  moment: Moment;
  game: PlayerView;
  tier: Tier;
  /** The room's seats, for the win's portraits. */
  roster?: readonly LobbySeat[];
  onDone: () => void;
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
