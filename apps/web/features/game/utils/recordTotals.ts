import type { Office, Policy, Vote } from '@secret-hitler/core';
import type { RecordSummary } from './recordCards.ts';

export type RecordCount =
  | { kind: 'office'; key: Office; label: string; value: number; text: string }
  | { kind: 'policy'; key: Policy; label: string; value: number; text: string }
  | { kind: 'vote'; key: Vote; label: string; value: number; text: string };

/** One engraved total: its name, then two counts, each with one label and one spoken line. */
export type RecordTotal = { title: string; counts: RecordCount[] };

const times = (n: number) => (n === 1 ? 'once' : `${n} times`);

function office(key: Office, label: string, value: number): RecordCount {
  const text = value === 0 ? `Never elected ${label}` : `Elected ${label} ${times(value)}`;
  return { kind: 'office', key, label, value, text };
}

function policy(key: Policy, label: string, value: number): RecordCount {
  const count = value === 0 ? 'no' : String(value);
  const text = `Enacted ${count} ${label} ${value === 1 ? 'policy' : 'policies'}`;
  return { kind: 'policy', key, label, value, text };
}

function vote(key: Vote, label: string, value: number): RecordCount {
  const text = value === 0 ? `Never voted ${label}` : `Voted ${label} ${times(value)}`;
  return { kind: 'vote', key, label, value, text };
}

/** The record's three totals as the sheet engraves and reads them. */
export function recordTotals({ elected, enacted, voted }: RecordSummary): RecordTotal[] {
  return [
    {
      title: 'Elected',
      counts: [
        office('president', 'President', elected.president),
        office('chancellor', 'Chancellor', elected.chancellor),
      ],
    },
    {
      title: 'Enacted',
      counts: [
        policy('liberal', 'Liberal', enacted.liberal),
        policy('fascist', 'Fascist', enacted.fascist),
      ],
    },
    {
      title: 'Voted',
      counts: [vote('ja', 'Ja!', voted.ja), vote('nein', 'Nein', voted.nein)],
    },
  ];
}
