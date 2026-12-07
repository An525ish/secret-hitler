'use client';

import { useState, type CSSProperties } from 'react';
import { powerTrack, type BoardView } from '@secret-hitler/core';
import { PolicyRail } from '@/features/game';
import { InsigniaSvg, type InsigniaName } from '@/shared/components/art';
import { Button } from '@/shared/components/ui';
import { POWER_META } from '@/shared/constants/game';
import { Section } from './Section';

const board = (liberal: number, fascist: number, players: number, veto = false): BoardView => ({
  liberal,
  fascist,
  electionTracker: 0,
  drawCount: 17 - liberal - fascist,
  discardCount: 0,
  powers: [...powerTrack(players)],
  vetoUnlocked: veto,
});

const STILLS = [
  { label: 'Empty', board: board(0, 0, 5) },
  { label: '2L / 3F', board: board(2, 3, 7) },
  { label: '4L / 5F, veto', board: board(4, 5, 9, true) },
  { label: 'Liberal win', board: board(5, 2, 5) },
  { label: 'Fascist win', board: board(1, 6, 7, true) },
] as const;

/** The game's rail widths: a 320 phone, a Pixel 7 and a desktop. */
const SIZES = [
  { label: 'Phone, 320', style: { '--rail-w': '2.25rem' } as CSSProperties },
  { label: 'Pixel 7', style: { '--rail-w': '2.75rem' } as CSSProperties },
  { label: 'Desktop', style: { '--rail-w': '4.5rem' } as CSSProperties },
] as const;

const INSIGNIA: readonly { name: InsigniaName; label: string }[] = [
  ...(['peek', 'investigate', 'specialElection', 'execution'] as const).map((name) => ({
    name,
    label: POWER_META[name].label,
  })),
  { name: 'laurel', label: 'Win' },
];

const noop = () => {};

function Pair({ value }: { value: BoardView }) {
  return (
    <div className="flex items-center gap-2">
      <PolicyRail party="liberal" board={value} onBoards={noop} />
      <PolicyRail party="fascist" board={value} onBoards={noop} />
    </div>
  );
}

/** Dev only: the policy rails still at three widths, then live so stamps and the win glow can be checked. */
export function RailGallery() {
  const [liberal, setLiberal] = useState(1);
  const [fascist, setFascist] = useState(2);
  const [opened, setOpened] = useState(0);

  return (
    <Section title="Policy rails">
      <p className="text-sm text-paper-muted">
        Liberal on the left edge, Fascist on the right, slot 1 at the top. Filled wells sit still
        when a rail appears; enact one and only that well stamps in.
      </p>
      <figure className="flex flex-col gap-2">
        <figcaption className="text-xs text-paper-muted">Insignia at 24, 36 and 56px</figcaption>
        <div className="flex flex-wrap gap-5">
          {INSIGNIA.map(({ name, label }) => (
            <div key={name} className="flex flex-col items-center gap-1">
              <div className="flex items-end gap-2">
                <InsigniaSvg name={name} className="size-6" />
                <InsigniaSvg name={name} className="size-9" />
                <InsigniaSvg name={name} className="size-14" />
              </div>
              <span className="text-xs text-paper-muted">{label}</span>
            </div>
          ))}
        </div>
      </figure>
      {SIZES.map((size) => (
        <figure key={size.label} className="flex flex-col gap-2" style={size.style}>
          <figcaption className="text-xs text-paper-muted">{size.label}</figcaption>
          <div className="flex gap-5 overflow-x-auto pb-2">
            {STILLS.map((s) => (
              <div key={s.label} className="flex shrink-0 flex-col items-center gap-1">
                <Pair value={s.board} />
                <span className="text-xs text-paper-muted">{s.label}</span>
              </div>
            ))}
          </div>
        </figure>
      ))}

      <figure className="flex flex-col gap-3" style={SIZES[1].style}>
        <figcaption className="text-xs text-paper-muted">Live rails, Pixel 7 size</figcaption>
        <div key={opened} className="flex justify-center">
          <Pair value={board(liberal, fascist, 9, fascist >= 5)} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Button variant="secondary" onClick={() => setLiberal((n) => Math.min(5, n + 1))}>
            Enact Liberal
          </Button>
          <Button variant="secondary" onClick={() => setFascist((n) => Math.min(6, n + 1))}>
            Enact Fascist
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setLiberal(0);
              setFascist(0);
              setOpened((n) => n + 1);
            }}
          >
            Reset
          </Button>
        </div>
      </figure>
    </Section>
  );
}
