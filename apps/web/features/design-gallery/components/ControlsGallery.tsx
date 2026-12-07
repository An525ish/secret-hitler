'use client';

import { useState, type ComponentProps } from 'react';
import { Menu } from 'lucide-react';
import type { PlayerView } from '@secret-hitler/core';
import { ClaimSlip, TurnBanner } from '@/features/game';
import { HoldButton, HoldHint } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { VIEWS } from '../utils/games';
import { Section } from './Section';

type Slip = ComponentProps<typeof ClaimSlip>['slip'];

const SLIPS: Slip[] = [
  {
    name: 'Ada',
    office: 'president',
    hand: ['liberal', 'fascist', 'fascist'],
    sentence: 'Ada claims 1 Liberal and 2 Fascist as President',
  },
  {
    name: 'Sam',
    office: 'chancellor',
    hand: ['liberal', 'liberal'],
    sentence: 'Sam claims 2 Liberal as Chancellor',
  },
  {
    name: 'Grace Hopper-Lovelace',
    office: 'president',
    hand: ['fascist', 'fascist', 'fascist'],
    sentence: 'Grace Hopper-Lovelace claims 3 Fascist as President',
  },
];

const WIDTHS = [
  { label: 'Phone, 320', width: 'w-80' },
  { label: 'Pixel 7, 412', width: 'w-[25.75rem]' },
] as const;

const BANNERS = [
  { label: 'Your move', game: VIEWS.discard },
  { label: 'Your vote', game: VIEWS.vote },
  { label: 'Waiting', game: VIEWS.claims },
] as const;

/** The corner row at a phone's width: the banner and a stand-in menu button. */
function CornerRow({ width, game }: { width: string; game: PlayerView }) {
  return (
    <div className={cn('@container relative h-14 max-w-full shrink-0 bg-ink-950', width)}>
      <div className="absolute inset-0 flex items-center justify-end pr-2 [--hud-pad:0.5rem]">
        <TurnBanner tier="compact" game={game} />
        <span className="grid size-11 place-items-center text-paper hud-pill">
          <Menu aria-hidden className="size-5" />
        </span>
      </div>
    </div>
  );
}

/** Dev only: the turn banner, the hold button's states and the claim slip. */
export function ControlsGallery() {
  const [confirmed, setConfirmed] = useState(0);

  return (
    <Section title="Game controls">
      <p className="text-sm text-paper-muted">
        The turn banner at a phone&apos;s width beside the menu: loud on your move, quiet with names
        lit while you wait. Hold a button to see the fill sweep and the done state.
      </p>
      {WIDTHS.map((w) => (
        <figure key={w.label} className="flex flex-col gap-2 overflow-x-auto">
          <figcaption className="text-xs text-paper-muted">{w.label}</figcaption>
          {BANNERS.map((b) => (
            <div key={b.label} className="flex flex-col gap-1">
              <CornerRow width={w.width} game={b.game} />
              <span className="text-xs text-paper-muted">{b.label}</span>
            </div>
          ))}
        </figure>
      ))}

      <div className="flex flex-col gap-3" data-gallery="hold">
        <HoldButton variant="primary" durationMs={700} onConfirm={() => setConfirmed((n) => n + 1)}>
          Nominate Ada
        </HoldButton>
        <HoldButton durationMs={1500} onConfirm={() => setConfirmed((n) => n + 1)}>
          Execute Linus
        </HoldButton>
        <HoldButton variant="primary" disabled onConfirm={() => {}}>
          Enact policy 2
        </HoldButton>
        <HoldHint>Pick a policy to discard</HoldHint>
        <p className="text-sm text-paper-muted" aria-live="polite">
          Confirmed {confirmed} {confirmed === 1 ? 'time' : 'times'}
        </p>
      </div>

      <div className="flex flex-col gap-2 font-typewriter text-[0.8125rem]" data-gallery="slips">
        <span className="font-sans text-xs text-paper-muted">
          On the caption, then in the drawer
        </span>
        <ul className="flex w-80 max-w-full flex-col gap-1 bg-ink-950 px-3 py-1">
          {SLIPS.map((slip) => (
            <li key={slip.sentence} className="flex h-11 min-w-0 items-center">
              <ClaimSlip slip={slip} />
            </li>
          ))}
        </ul>
        <ul className="flex w-80 max-w-full flex-col gap-1.5 rounded-sm p-3 text-sm surface-paper">
          {SLIPS.map((slip) => (
            <li key={slip.sentence} className="border-l-4 border-ink-950/15 py-0.5 pl-2">
              <ClaimSlip slip={slip} />
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
