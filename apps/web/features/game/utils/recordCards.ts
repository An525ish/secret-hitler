import {
  HAND_SIZE,
  type Office,
  type PlayerId,
  type PlayerView,
  type Policy,
  type Power,
  type Role,
  type Vote,
} from '@secret-hitler/core';
import { bannerParts, type BannerPart } from './banner.ts';
import type { PlayerRecord, RecordFact, RecordRound, Tally } from './playerRecord.ts';
import { BALLOT_LABEL } from './primary.ts';
import { nameOf } from './view.ts';

/** A spoken line with the other players' names marked, so the sheet can light them. */
export type RecordLine = { text: string; parts: BannerPart[] };

export type RecordOffice = {
  office: Office;
  /** "Nominated by Ben" on a Chancellor's record, "Nominated Ben" on a President's. */
  nomination: RecordLine;
  /** Null while the table is still voting. */
  tally: Tally | null;
  /** "Elected 5 to 0", "Rejected 2 to 3" or "Voting now". */
  result: RecordLine;
  enacted: Policy | null;
  vetoed: boolean;
  /** "Enacted a Fascist policy", "Vetoed both policies", "In session"; null when nothing came of it. */
  outcome: RecordLine | null;
};

export type RecordPower = { power: Power; line: RecordLine };

/** One round of the timeline: what this player did, or had done to them, in it. */
export type RecordCard = {
  key: string;
  round: number;
  /** Only a ballot on someone else's government: drawn as one slim line. */
  slim: boolean;
  office: RecordOffice | null;
  vote: { vote: Vote; line: RecordLine } | null;
  /** Liberals first, as the claim slip fans them. */
  claim: { hand: Policy[]; line: RecordLine } | null;
  powers: RecordPower[];
};

/** Elected terms, the policies their governments enacted, and their ballots. */
export type RecordSummary = {
  elected: Record<Office, number>;
  enacted: Record<Policy, number>;
  voted: Record<Vote, number>;
};

export type RecordHeader = {
  name: string;
  /** The office sign they hold now; `nominee` while the table votes on them. */
  office: Office | 'nominee' | null;
  termLimited: boolean;
  /** "Executed by Ben"; null while alive. */
  executed: RecordLine | null;
  /** "Investigated by Ben", never what was seen. */
  investigated: RecordLine | null;
  /** Only at game over, as the view reveals it. */
  role: Role | null;
  summary: RecordSummary;
};

const OFFICE_LABEL: Record<Office, string> = { president: 'President', chancellor: 'Chancellor' };
const CLAIM_HAND: Record<Office, number> = { president: HAND_SIZE, chancellor: HAND_SIZE - 1 };
const POLICY_LABEL: Record<Policy, string> = { liberal: 'Liberal', fascist: 'Fascist' };

const USED: Record<Power, (target: string) => string> = {
  investigate: (target) => `Investigated ${target}`,
  peek: () => 'Peeked at the deck',
  specialElection: (target) => `Made ${target} the next President`,
  execution: (target) => `Executed ${target}`,
};

const TARGETED: Record<Exclude<Power, 'peek'>, (president: string) => string> = {
  investigate: (president) => `Investigated by ${president}`,
  specialElection: (president) => `Made President by ${president}`,
  execution: (president) => `Executed by ${president}`,
};

type Say = (text: string) => RecordLine;

/** Lines that mark every other player's name; the record's own name stays plain. */
function speaker(game: PlayerView, owner: PlayerId): Say {
  const names = game.players.filter((p) => p.id !== owner).map((p) => p.name);
  return (text) => ({ text, parts: bannerParts(text, names) });
}

function handOf(liberals: number, size: number): Policy[] {
  return Array.from({ length: size }, (_, i): Policy => (i < liberals ? 'liberal' : 'fascist'));
}

/** "2 Liberal and 1 Fascist", "3 Fascist". */
function spokenHand(liberals: number, size: number): string {
  const fascists = size - liberals;
  return [liberals > 0 && `${liberals} Liberal`, fascists > 0 && `${fascists} Fascist`]
    .filter(Boolean)
    .join(' and ');
}

type OfficeFact = Extract<RecordFact, { kind: 'office' }>;

/** `over`: an elected government with no outcome was cut short by the win, not still sitting. */
function officeOf(fact: OfficeFact, partner: string, say: Say, over: boolean): RecordOffice {
  const { office, tally, outcome } = fact;
  const enacted = outcome === 'liberal' || outcome === 'fascist' ? outcome : null;
  const verdict = outcome === 'failed' ? 'Rejected' : 'Elected';
  const outcomeText =
    (outcome === 'vetoed' && 'Vetoed both policies') ||
    (enacted && `Enacted a ${POLICY_LABEL[enacted]} policy`) ||
    (tally && !outcome && !over && 'In session') ||
    null;
  return {
    office,
    nomination: say(office === 'president' ? `Nominated ${partner}` : `Nominated by ${partner}`),
    tally,
    result: say(tally ? `${verdict} ${tally.ja} to ${tally.nein}` : 'Voting now'),
    enacted,
    vetoed: outcome === 'vetoed',
    outcome: outcomeText ? say(outcomeText) : null,
  };
}

function cardOf(round: RecordRound, record: PlayerRecord, game: PlayerView): RecordCard {
  const say = speaker(game, record.playerId);
  const who = (id: PlayerId | null) => nameOf(game, id);
  const card: RecordCard = {
    key: round.key,
    round: round.round,
    slim: false,
    office: null,
    vote: null,
    claim: null,
    powers: [],
  };
  for (const fact of round.facts) {
    switch (fact.kind) {
      case 'office':
        card.office = officeOf(fact, who(fact.partnerId), say, game.phase === 'gameOver');
        break;
      case 'vote': {
        const ballot = BALLOT_LABEL[fact.vote];
        const own = [fact.presidentId, fact.chancellorId].includes(record.playerId);
        const on = ` on ${who(fact.presidentId)} and ${who(fact.chancellorId)}`;
        card.vote = { vote: fact.vote, line: say(`Voted ${ballot}${own ? '' : on}`) };
        break;
      }
      case 'claim': {
        const size = CLAIM_HAND[fact.office];
        const text = `Claimed ${spokenHand(fact.liberals, size)} as ${OFFICE_LABEL[fact.office]}`;
        card.claim = { hand: handOf(fact.liberals, size), line: say(text) };
        break;
      }
      case 'power':
        card.powers.push({ power: fact.power, line: say(USED[fact.power](who(fact.targetId))) });
        break;
      case 'targeted':
        card.powers.push({
          power: fact.power,
          line: say(TARGETED[fact.power](who(fact.presidentId))),
        });
        break;
      default: {
        const unreachable: never = fact;
        return unreachable;
      }
    }
  }
  card.slim = card.vote !== null && !card.office && !card.claim && card.powers.length === 0;
  return card;
}

/** The record's timeline, one card per round, newest first. */
export function recordCards(game: PlayerView, record: PlayerRecord): RecordCard[] {
  return record.rounds.map((round) => cardOf(round, record, game));
}

function summaryOf(record: PlayerRecord): RecordSummary {
  const summary: RecordSummary = {
    elected: { president: 0, chancellor: 0 },
    enacted: { liberal: 0, fascist: 0 },
    voted: { ja: 0, nein: 0 },
  };
  for (const fact of record.rounds.flatMap((r) => r.facts)) {
    if (fact.kind === 'vote') summary.voted[fact.vote] += 1;
    if (fact.kind !== 'office' || !fact.tally || fact.outcome === 'failed') continue;
    summary.elected[fact.office] += 1;
    if (fact.outcome === 'liberal' || fact.outcome === 'fascist')
      summary.enacted[fact.outcome] += 1;
  }
  return summary;
}

/** The dossier's head: name, the sign they hold, stamps and the totals. Public facts only. */
export function recordHeader(game: PlayerView, record: PlayerRecord): RecordHeader {
  const say = speaker(game, record.playerId);
  const targeted = (power: 'investigate' | 'execution') => {
    const fact = record.rounds
      .flatMap((r) => r.facts)
      .find((f) => f.kind === 'targeted' && f.power === power);
    return fact?.kind === 'targeted' ? say(TARGETED[power](nameOf(game, fact.presidentId))) : null;
  };
  const { status } = record;
  const office =
    (status.includes('president') && 'president') ||
    (status.includes('chancellor') && 'chancellor') ||
    (status.includes('nominee') && 'nominee') ||
    null;
  return {
    name: nameOf(game, record.playerId),
    office,
    termLimited: status.includes('termLimited'),
    executed: status.includes('executed') ? (targeted('execution') ?? say('Executed')) : null,
    investigated: targeted('investigate'),
    role: record.role,
    summary: summaryOf(record),
  };
}
