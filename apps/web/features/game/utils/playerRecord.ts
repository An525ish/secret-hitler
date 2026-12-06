import {
  HAND_SIZE,
  type Office,
  type PlayerId,
  type PlayerView,
  type Policy,
  type Power,
  type PublicPlayer,
  type Role,
  type Vote,
} from '@secret-hitler/core';
import { formatClaimLabel } from './claims.ts';
import { filmFrames, type FilmFrame } from './filmStrip.ts';
import { BALLOT_LABEL } from './primary.ts';
import { nameOf } from './view.ts';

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
    game.phase === 'nominating' && player.alive && player.termLimited && 'termLimited',
    !player.alive && 'executed',
  ].filter((s): s is RecordStatus => typeof s === 'string');
}

/**
 * One player's public record from the film strip (the public log) and public player fields,
 * never `hand`, `peek`, `mySessions` or `party`, so every seat reads the same record.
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

/** A Liberal or Fascist policy enacted, or the power used, for the glyph beside a line. */
export type RecordMark = Policy | Power | null;
export type RecordLine = { key: string; text: string; mark: RecordMark };
export type RecordGroup = { key: string; title: string; lines: RecordLine[] };

const OFFICE_LABEL: Record<Office, string> = { president: 'President', chancellor: 'Chancellor' };
const CLAIM_HAND: Record<Office, number> = { president: HAND_SIZE, chancellor: HAND_SIZE - 1 };
const POLICY_LABEL: Record<Policy, string> = { liberal: 'Liberal', fascist: 'Fascist' };

const USED: Record<Power, (target: string) => string> = {
  investigate: (target) => `Investigated ${target}`,
  peek: () => 'Peeked at the deck',
  specialElection: (target) => `Made ${target} the next President`,
  execution: (target) => `Executed ${target}`,
};

const TARGETED: Record<TargetPower, (president: string) => string> = {
  investigate: (president) => `Investigated by ${president}`,
  specialElection: (president) => `Made President by ${president}`,
  execution: (president) => `Executed by ${president}`,
};

type OfficeFact = Extract<RecordFact, { kind: 'office' }>;

/** `over`: an elected government with no outcome was cut short by the win, not still sitting. */
function resultText({ tally, outcome }: OfficeFact, over: boolean): string {
  if (!tally) return 'Up for a vote.';
  if (outcome === 'failed') return `Voted down ${tally.ja} to ${tally.nein}.`;
  const elected = `Elected ${tally.ja} to ${tally.nein}.`;
  if (outcome === 'vetoed') return `${elected} Vetoed both policies.`;
  if (outcome) return `${elected} Enacted a ${POLICY_LABEL[outcome]} policy.`;
  return over ? elected : `${elected} In session.`;
}

function lineFor(
  fact: RecordFact,
  record: PlayerRecord,
  game: PlayerView,
): Omit<RecordLine, 'key'> {
  const who = (id: PlayerId | null) => nameOf(game, id);
  switch (fact.kind) {
    case 'office': {
      const opening =
        fact.office === 'president'
          ? `President. Nominated ${who(fact.partnerId)}.`
          : `Chancellor, nominated by ${who(fact.partnerId)}.`;
      const policy = fact.outcome === 'liberal' || fact.outcome === 'fascist' ? fact.outcome : null;
      return { text: `${opening} ${resultText(fact, game.phase === 'gameOver')}`, mark: policy };
    }
    case 'vote': {
      const ballot = BALLOT_LABEL[fact.vote];
      const own = fact.presidentId === record.playerId || fact.chancellorId === record.playerId;
      const text = own
        ? `Voted ${ballot}`
        : `Voted ${ballot} on ${who(fact.presidentId)} and ${who(fact.chancellorId)}`;
      return { text, mark: null };
    }
    case 'claim': {
      const label = formatClaimLabel(fact.liberals, CLAIM_HAND[fact.office]);
      return { text: `Claimed ${label} as ${OFFICE_LABEL[fact.office]}`, mark: null };
    }
    case 'power':
      return { text: USED[fact.power](who(fact.targetId)), mark: fact.power };
    case 'targeted':
      return { text: TARGETED[fact.power](who(fact.presidentId)), mark: fact.power };
    default: {
      const unreachable: never = fact;
      return unreachable;
    }
  }
}

/** The record as short spoken lines, one group per round, newest first. */
export function recordLines(game: PlayerView, record: PlayerRecord): RecordGroup[] {
  return record.rounds.map(({ key, round, facts }) => ({
    key,
    title: `Round ${round}`,
    lines: facts.map((fact, i) => ({ key: `${key}-${i}`, ...lineFor(fact, record, game) })),
  }));
}
