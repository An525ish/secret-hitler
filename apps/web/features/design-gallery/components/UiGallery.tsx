'use client';

import { useState } from 'react';
import { powerTrack } from '@secret-hitler/core';
import {
  Avatar,
  Badge,
  Button,
  Dialog,
  ElectionTracker,
  HoldButton,
  Input,
  PeekGuard,
  RoleCard,
  Sheet,
  Track,
  VoteCard,
  type BadgeKind,
} from '@/shared/components/ui';
import { ArtGallery } from './ArtGallery';
import { CardGallery } from './CardGallery';
import { Section } from './Section';
import { TableGallery } from './TableGallery';

const BADGES: BadgeKind[] = ['host', 'you', 'away', 'termLimited', 'liberal', 'fascist', 'hitler'];
const NAMES = ['Ada', 'Grace Hopper', 'Linus', 'Zoë', '🦊 Fox', 'Ming Na'];

export function UiGallery() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [executed, setExecuted] = useState(0);

  return (
    <main id="main" className="mx-auto flex max-w-md flex-col gap-10 px-4 pt-safe pb-48">
      <h1 className="font-display text-5xl font-black tracking-tight uppercase">Poster Noir</h1>

      <ArtGallery />
      <Section title="Fields">
        <div className="flex flex-col gap-3">
          <Input placeholder="Your name" aria-label="Demo name" />
          <Input
            placeholder="ABCD"
            aria-label="Demo room code"
            aria-invalid
            className="font-display text-2xl tracking-[0.3em] uppercase"
          />
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-col gap-3">
          <Button size="lg">Start game</Button>
          <Button variant="secondary">Share code</Button>
          <Button variant="ghost">Leave room</Button>
          <Button variant="danger">Kick player</Button>
          <Button loading>Joining</Button>
          <HoldButton onConfirm={() => setExecuted((n) => n + 1)}>Execute Ada</HoldButton>
          <p className="text-sm text-paper-muted" aria-live="polite">
            Confirmed {executed} {executed === 1 ? 'time' : 'times'}
          </p>
        </div>
      </Section>

      <Section title="Peek guard">
        <PeekGuard subject="your role" className="mx-auto h-56 w-40">
          <RoleCard role="hitler" />
        </PeekGuard>
      </Section>

      <CardGallery />

      <Section title="Players">
        <ul className="grid grid-cols-2 gap-3">
          {NAMES.map((name, i) => (
            <li
              key={name}
              className="flex items-center gap-3 rounded-card border border-ink-700 bg-ink-900 p-2"
            >
              <Avatar avatar={i * 3} dead={i === 4} />
              <span className="flex min-w-0 flex-col items-start gap-1">
                <span className="max-w-full truncate font-medium">{name}</span>
                <Badge kind={BADGES[i] ?? 'you'} />
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          {BADGES.map((b) => (
            <Badge key={b} kind={b} />
          ))}
        </div>
      </Section>

      <Section title="Board">
        <Track party="liberal" enacted={2} />
        <Track party="fascist" enacted={5} powers={powerTrack(9)} vetoUnlocked />
        <Track party="fascist" enacted={1} powers={powerTrack(5)} />
        <ElectionTracker count={2} />
      </Section>

      <TableGallery />

      <Section title="Dialog">
        <Button variant="secondary" onClick={() => setDialogOpen(true)}>
          Open dialog
        </Button>
        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Leave the room?"
          description="Your seat stays reserved for 90 seconds in case you come back."
        >
          <div className="flex flex-col gap-3">
            <Button variant="danger" onClick={() => setDialogOpen(false)}>
              Leave room
            </Button>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              Stay
            </Button>
          </div>
        </Dialog>
      </Section>

      <Sheet title="Vote on this government" className="fixed inset-x-0 bottom-0 mx-auto max-w-md">
        <div className="flex justify-center gap-4">
          <VoteCard vote="ja" size="sm" />
          <VoteCard vote="nein" size="sm" />
        </div>
      </Sheet>
    </main>
  );
}
