import {
  HAND_SIZE,
  type LogEntry,
  type PlayerId,
  type PlayerView,
  type Vote,
} from '@secret-hitler/core';
import { formatClaimLabel } from './claims.ts';
import { nameOf, WIN_REASON } from './view.ts';

const OFFICE = { president: 'President', chancellor: 'Chancellor' } as const;

function tally(votes: Record<PlayerId, Vote>): { ja: number; nein: number } {
  let ja = 0;
  let nein = 0;
  for (const v of Object.values(votes)) {
    if (v === 'ja') ja += 1;
    else nein += 1;
  }
  return { ja, nein };
}

/** One spoken line for a public log entry. Never includes private card contents. */
export function formatLogEntry(entry: LogEntry, game: PlayerView): string {
  const who = (id: PlayerId) => nameOf(game, id);

  switch (entry.type) {
    case 'gameStarted':
      return `${who(entry.presidentId)} is the first President`;
    case 'nominated':
      return `${who(entry.presidentId)} nominated ${who(entry.chancellorId)}`;
    case 'election': {
      const { ja, nein } = tally(entry.votes);
      return entry.passed
        ? `Elected ${who(entry.presidentId)} and ${who(entry.chancellorId)}. ${ja} Ja, ${nein} Nein`
        : `Election failed. ${ja} Ja, ${nein} Nein`;
    }
    case 'policyEnacted':
      return entry.chaos
        ? `Chaos: ${entry.policy === 'liberal' ? 'Liberal' : 'Fascist'} policy enacted`
        : `${entry.policy === 'liberal' ? 'Liberal' : 'Fascist'} policy enacted`;
    case 'vetoProposed':
      return `${who(entry.chancellorId)} proposed a veto`;
    case 'vetoResolved':
      return entry.accepted
        ? `${who(entry.presidentId)} accepted the veto`
        : `${who(entry.presidentId)} refused the veto`;
    case 'deckReshuffled':
      return 'Deck reshuffled';
    case 'investigated':
      return `${who(entry.presidentId)} investigated ${who(entry.targetId)}`;
    case 'peeked':
      return `${who(entry.presidentId)} peeked at the deck`;
    case 'specialElection':
      return `${who(entry.presidentId)} made ${who(entry.targetId)} the next President`;
    case 'executed':
      return `${who(entry.presidentId)} executed ${who(entry.targetId)}`;
    case 'claim': {
      const handSize = entry.office === 'president' ? HAND_SIZE : HAND_SIZE - 1;
      return `${who(entry.playerId)} claims ${formatClaimLabel(entry.liberals, handSize)} as ${OFFICE[entry.office]}`;
    }
    case 'gameOver':
      return game.winner === 'liberal'
        ? `Liberals win. ${WIN_REASON[entry.reason]}`
        : `Fascists win. ${WIN_REASON[entry.reason]}`;
  }
}

export type LogTone = 'liberal' | 'fascist' | null;

/** Which side of the board an entry moved, for the stripe beside it. Public info only. */
function toneOf(entry: LogEntry): LogTone {
  if (entry.type === 'policyEnacted') return entry.policy;
  if (entry.type === 'executed') return 'fascist';
  return null;
}

export function logLines(game: PlayerView): { key: string; text: string; tone: LogTone }[] {
  return game.log.map((entry, i) => ({
    key: `${i}-${entry.type}`,
    text: formatLogEntry(entry, game),
    tone: toneOf(entry),
  }));
}
