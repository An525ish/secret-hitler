'use client';

import { useState } from 'react';
import { CHAOS_AT, powerTrack } from '@secret-hitler/core';
import { Button, ElectionTracker, Track } from '@/shared/components/ui';
import { Section } from './Section';

const STILLS = [
  { label: 'Empty', liberal: 0, fascist: 0, players: 5, veto: false },
  { label: 'Midgame, 7 players', liberal: 2, fascist: 3, players: 7, veto: false },
  { label: 'Veto unlocked, 9 players', liberal: 4, fascist: 5, players: 9, veto: true },
] as const;

/** Dev only: the brass boards and the election gauge, still, then live so stamps can be checked. */
export function BoardGallery() {
  const [liberal, setLiberal] = useState(1);
  const [fascist, setFascist] = useState(2);
  const [tracker, setTracker] = useState(1);
  const [opened, setOpened] = useState(0);

  return (
    <Section title="Brass boards">
      <p className="text-sm text-paper-muted">
        Filled slots sit still when a board appears. Enact one and only that slot stamps in.
      </p>
      {STILLS.map((s) => (
        <figure key={s.label} className="flex flex-col gap-2">
          <figcaption className="text-xs text-paper-muted">{s.label}</figcaption>
          <Track party="liberal" enacted={s.liberal} />
          <Track
            party="fascist"
            enacted={s.fascist}
            powers={powerTrack(s.players)}
            vetoUnlocked={s.veto}
          />
        </figure>
      ))}
      <figure className="flex flex-col gap-2">
        <figcaption className="text-xs text-paper-muted">Election tracker, 0 to 3</figcaption>
        {Array.from({ length: CHAOS_AT + 1 }, (_, count) => (
          <ElectionTracker key={count} count={count} />
        ))}
      </figure>

      <figure className="flex flex-col gap-3">
        <figcaption className="text-xs text-paper-muted">Live board, phone size</figcaption>
        <div key={opened} className="flex flex-col gap-2">
          <Track party="liberal" enacted={liberal} compact />
          <Track party="fascist" enacted={fascist} powers={powerTrack(5)} compact />
          <div className="flex justify-center">
            <ElectionTracker count={tracker} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setLiberal((n) => Math.min(5, n + 1))}>
            Enact Liberal
          </Button>
          <Button variant="secondary" onClick={() => setFascist((n) => Math.min(6, n + 1))}>
            Enact Fascist
          </Button>
          <Button variant="secondary" onClick={() => setTracker((n) => (n + 1) % (CHAOS_AT + 1))}>
            Fail an election
          </Button>
          <Button variant="ghost" onClick={() => setOpened((n) => n + 1)}>
            Reopen the board
          </Button>
        </div>
      </figure>
    </Section>
  );
}
