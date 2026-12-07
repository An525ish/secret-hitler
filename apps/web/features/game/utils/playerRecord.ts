import type {
  Office,
  PlayerId,
  PlayerView,
  Policy,
  Power,
  PublicPlayer,
  Role,
  Vote,
} from '@secret-hitler/core';
import { showsTermLimit } from './benches.ts';
import { filmFrames, type FilmFrame } from './filmStrip.ts';

export type Tally = { ja: number; nein: number };

/** What a government did. Null while its vote or session is open, or when the game ended first. */
export type GovernmentOutcome = Policy | 'vetoed' | 'failed' | null;

type TargetPower = Exclude<Power, 'peek'>;

/** One public fact about the player, by id only, so the copy can name people. */
export type RecordFact =
  | {
      kind: 'office';
      office: Office;
      /** The other officer: the nominee for a President, the President for a Chancellor. */
      partnerId: PlayerId;
      /** Null while the table is still voting. */
      tally: Tally | null;
      outcome: GovernmentOutcome;
    }
  | { kind: 'vote'; vote: Vote; presidentId: PlayerId; chancellorId: PlayerId }
  | { kind: 'claim'; office: Office; liberals: number }
  /** A power used as President; `targetId` is null for a peek. */
  | { kind: 'power'; power: Power; targetId: PlayerId | null }
  /** A power a President used on this player. An investigation never carries its result. */
  | { kind: 'targeted'; power: TargetPower; presidentId: PlayerId };

/** A round is a nomination, numbered like the replay's film strip. */
export type RecordRound = { key: string; round: number; facts: RecordFact[] };

export type RecordStatus = 'president' | 'chancellor' | 'nominee' | 'termLimited' | 'executed';

export type PlayerRecord = {
  playerId: PlayerId;
  status: RecordStatus[];
  /** Only at game over, when every seat sees every role. */
  role: Role | null;
  /** Rounds with something about this player, newest first. */
  rounds: RecordRound[];
};

type Round = Extract<FilmFrame, { kind: 'round' }>;

function outcomeOf(round: Round): GovernmentOutcome {
  if (round.vote && !round.vote.passed) return 'failed';
  if (round.vetoed) return 'vetoed';
  return round.policy;
}

function factsIn(round: Round, id: PlayerId): RecordFact[] {
  const { presidentId, chancellorId, vote, power } = round;
  const facts: RecordFact[] = [];
  if (presidentId === id || chancellorId === id) {
    const president = presidentId === id;
    facts.push({
      kind: 'office',
      office: president ? 'president' : 'chancellor',
      partnerId: president ? chancellorId : presidentId,
      tally: vote ? { ja: vote.ja, nein: vote.nein } : null,
      outcome: outcomeOf(round),
    });
  }
  const ballot = vote?.votes[id];
  if (ballot) facts.push({ kind: 'vote', vote: ballot, presidentId, chancellorId });
  for (const { playerId, office, liberals } of round.claims) {
    if (playerId === id) facts.push({ kind: 'claim', office, liberals });
  }
  if (power && presidentId === id) facts.push({ kind: 'power', ...power });
  if (power && power.power !== 'peek' && power.targetId === id) {
    facts.push({ kind: 'targeted', power: power.power, presidentId });
  }
  return facts;
}

function statusOf(game: PlayerView, player: PublicPlayer): RecordStatus[] {
  const nominee = game.phase === 'voting';
  return [
    player.id === game.presidentId && 'president',
    player.id === game.chancellorId && (nominee ? 'nominee' : 'chancellor'),
    showsTermLimit(game, player) && 'termLimited',
    !player.alive && 'executed',
  ].filter((s): s is RecordStatus => typeof s === 'string');
}

/**
 * One player's public record from the film strip (the public log) and public player fields,
 * never `hand`, `peek`, `mySessions` or `party`, so every seat reads the same record.
 * `recordCards` and `recordHeader` turn it into the dossier's lines.
 */
export function playerRecord(game: PlayerView, playerId: PlayerId): PlayerRecord {
  const player = game.players.find((p) => p.id === playerId);
  const rounds = filmFrames(game).flatMap((frame): RecordRound[] => {
    if (frame.kind !== 'round') return [];
    const facts = factsIn(frame, playerId);
    return facts.length > 0 ? [{ key: frame.key, round: frame.round, facts }] : [];
  });
  return {
    playerId,
    status: player ? statusOf(game, player) : [],
    role: game.phase === 'gameOver' ? (player?.role ?? null) : null,
    rounds: rounds.reverse(),
  };
}
