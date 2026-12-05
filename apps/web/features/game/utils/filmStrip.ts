import type {
  Office,
  Party,
  PlayerId,
  PlayerView,
  Policy,
  Power,
  Role,
  Vote,
  WinReason,
} from '@secret-hitler/core';

export type FrameVote = {
  ja: number;
  nein: number;
  passed: boolean;
  votes: Record<PlayerId, Vote>;
};
/** `targetId` is null for a peek. */
export type FramePower = { power: Power; targetId: PlayerId | null };
export type FrameClaim = { playerId: PlayerId; office: Office; liberals: number };
export type FilmFrame =
  | {
      kind: 'round';
      key: string;
      round: number;
      presidentId: PlayerId;
      chancellorId: PlayerId;
      vote: FrameVote | null;
      policy: Policy | null;
      vetoed: boolean;
      power: FramePower | null;
      claims: FrameClaim[];
    }
  | { kind: 'chaos'; key: string; policy: Policy }
  | {
      kind: 'cast';
      key: 'cast';
      winner: Party;
      reason: WinReason;
      players: { id: PlayerId; role: Role; alive: boolean }[];
    };

type RoundFrame = Extract<FilmFrame, { kind: 'round' }>;

const OFFICER = { president: 'presidentId', chancellor: 'chancellorId' } as const;

function frameVote(votes: Record<PlayerId, Vote>, passed: boolean): FrameVote {
  const ballots = Object.values(votes);
  const ja = ballots.filter((v) => v === 'ja').length;
  return { ja, nein: ballots.length - ja, passed, votes: { ...votes } };
}

/**
 * The game replay, one frame per round, from the public log only (never `hand`, `peek`,
 * `mySessions` or `party`), so every seat and the table see the same strip.
 */
export function filmFrames(game: PlayerView): FilmFrame[] {
  const frames: FilmFrame[] = [];
  const rounds: RoundFrame[] = [];

  for (const [i, entry] of game.log.entries()) {
    const open = rounds.at(-1);
    switch (entry.type) {
      case 'nominated': {
        const round: RoundFrame = {
          kind: 'round',
          key: `r${rounds.length + 1}`,
          round: rounds.length + 1,
          presidentId: entry.presidentId,
          chancellorId: entry.chancellorId,
          vote: null,
          policy: null,
          vetoed: false,
          power: null,
          claims: [],
        };
        rounds.push(round);
        frames.push(round);
        break;
      }
      case 'election':
        if (open) open.vote = frameVote(entry.votes, entry.passed);
        break;
      case 'policyEnacted':
        if (entry.chaos) frames.push({ kind: 'chaos', key: `chaos${i}`, policy: entry.policy });
        else if (open) open.policy = entry.policy;
        break;
      case 'vetoResolved':
        if (open && entry.accepted) open.vetoed = true;
        break;
      case 'investigated':
        if (open) open.power = { power: 'investigate', targetId: entry.targetId };
        break;
      case 'peeked':
        if (open) open.power = { power: 'peek', targetId: null };
        break;
      case 'specialElection':
        if (open) open.power = { power: 'specialElection', targetId: entry.targetId };
        break;
      case 'executed':
        if (open) open.power = { power: 'execution', targetId: entry.targetId };
        break;
      case 'claim': {
        const { playerId, office, liberals } = entry;
        const session = rounds.findLast(
          (r) => r[OFFICER[office]] === playerId && (r.policy !== null || r.vetoed),
        );
        session?.claims.push({ playerId, office, liberals });
        break;
      }
      case 'gameStarted':
      case 'vetoProposed':
      case 'deckReshuffled':
      case 'gameOver':
        break;
      default: {
        const unhandled: never = entry;
        throw new Error(`Unknown log entry ${JSON.stringify(unhandled)}`);
      }
    }
  }

  const { phase, winner, winReason } = game;
  if (phase === 'gameOver' && winner && winReason) {
    const players = game.players.flatMap(({ id, role, alive }) =>
      role ? [{ id, role, alive }] : [],
    );
    if (players.length === game.players.length) {
      frames.push({ kind: 'cast', key: 'cast', winner, reason: winReason, players });
    }
  }
  return frames;
}
