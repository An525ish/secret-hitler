'use client';

import { useRef, type ReactNode } from 'react';
import type { LobbySeat, PlayerId, PlayerView, Vote } from '@secret-hitler/core';
import { VoteCard } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import { useCardGesture } from '../../hooks/useCardGesture';
import { useGameActions } from '../../hooks/useGameActions';
import { BALLOT_LABEL, type TurnPick } from '../../utils/primary';
import { nameOf } from '../../utils/view';
import { Portrait } from './Portrait';

type Props = {
  game: PlayerView;
  /** The room's seats, for the medallions. */
  roster: readonly LobbySeat[];
  pick: TurnPick;
  /** The ballot the server took. It flies out, then the tray closes. */
  cast: Vote | null;
  onChoose: (next: TurnPick) => void;
};

const BALLOTS: readonly Vote[] = ['ja', 'nein'];
const OTHER: Record<Vote, Vote> = { ja: 'nein', nein: 'ja' };
const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

/** The rise sits on the inner wrapper; the button's own translate follows the finger. */
const LOOK = {
  idle: 'duration-180 ease-spring',
  chosen: '-translate-y-[12%] scale-104 duration-180 ease-spring',
  other: 'opacity-60 duration-180 ease-spring',
  cast: '-translate-y-[120%] opacity-0 duration-250 ease-in',
} as const;

/**
 * One officer of the proposed government, standing beside the ballots. The photo shrinks with the
 * tray's room so the column is never taller than a ballot.
 */
function Candidate({ name, avatar, office }: { name: string; avatar: number; office: ReactNode }) {
  return (
    <p className="flex min-w-0 flex-col items-center gap-1 text-center">
      <Portrait
        avatar={avatar}
        className="w-[clamp(1.5rem,min((var(--room)_-_2.5rem)*3/4,14cqw),3rem)]"
      />
      <span className="flex max-w-full min-w-0 flex-col">
        <span className="truncate text-sm/4 font-semibold">{name}</span>
        <span className="sr-only">, </span>
        <span className="truncate text-[0.6875rem]/3.5 text-paper-muted">{office}</span>
      </span>
    </p>
  );
}

function Ballot({
  vote,
  look,
  focusable,
  onChoose,
  onCast,
  onArrow,
  buttonRef,
}: {
  vote: Vote;
  look: keyof typeof LOOK;
  focusable: boolean;
  onChoose: () => void;
  onCast: () => void;
  onArrow: () => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
}) {
  // Pressing a ballot lifts it too, so a slow tap or a press-then-flick still picks it.
  const { offset, handlers } = useCardGesture({
    onTap: onChoose,
    onHoldStart: onChoose,
    onSwipeUp: onCast,
  });

  return (
    <button
      ref={buttonRef}
      type="button"
      role="radio"
      aria-checked={look === 'chosen' || look === 'cast'}
      aria-label={BALLOT_LABEL[vote]}
      tabIndex={focusable ? 0 : -1}
      onKeyDown={(e) => {
        if (!ARROWS.has(e.key)) return;
        e.preventDefault();
        onArrow();
      }}
      {...handlers}
      style={{ translate: `0 ${offset}px` }}
      className={cn(
        'no-callout touch-none rounded-card select-none active:scale-97',
        offset === 0 && 'transition-[translate,scale] duration-150 ease-spring',
      )}
    >
      <span className={cn('relative block transition-[translate,scale,opacity]', LOOK[look])}>
        <VoteCard vote={vote} size="fluid" />
        {look === 'chosen' && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-card glow-brass transition-opacity duration-180 starting:opacity-0"
          />
        )}
      </span>
    </button>
  );
}

/**
 * Your ballot: Ja! and Nein as a radiogroup between the President and the nominee. Tap (or
 * press) one to pick it, then hold the caption's "Vote Ja!" or swipe the ballot up to cast it.
 * Arrow keys move and pick, Enter or Space picks. Once the server takes the vote, the ballot
 * flies out.
 */
export function VoteCloseUp({ game, roster, pick, cast, onChoose }: Props) {
  const { act, pending } = useGameActions();
  const buttons = useRef<Partial<Record<Vote, HTMLButtonElement | null>>>({});
  const chosen = cast ?? BALLOTS.find((b) => b === pick) ?? null;
  const president = nameOf(game, game.presidentId);
  const nominee = nameOf(game, game.chancellorId);
  const avatarOf = (id: PlayerId | null) => roster.find((s) => s.id === id)?.avatar ?? 0;

  const choose = (vote: Vote) => {
    if (vote !== chosen) haptic('tap');
    onChoose(vote);
  };

  const castBallot = (vote: Vote) => {
    if (pending) return;
    onChoose(vote);
    act({ type: 'vote', vote }, () => haptic('confirm'));
  };

  return (
    <div className="@container grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
      <Candidate name={president} avatar={avatarOf(game.presidentId)} office="President" />
      {/*
        A 5:7 ballot as tall as the tray's room, less the chosen one's rise, and narrow enough
        that both fit between the two officers (at least 4rem each).
      */}
      <div
        role="radiogroup"
        aria-label={`Vote on ${president} and ${nominee}`}
        inert={cast !== null}
        className="flex justify-center gap-3 pt-1 [--card-w:clamp(3.25rem,min((var(--room)_-_0.75rem)*5/7,(100cqw_-_9.75rem)/2),7rem)] @[30rem]:gap-5"
      >
        {BALLOTS.map((vote) => (
          <Ballot
            key={vote}
            vote={vote}
            look={vote === chosen ? (cast ? 'cast' : 'chosen') : chosen ? 'other' : 'idle'}
            focusable={(chosen ?? 'ja') === vote}
            onChoose={() => choose(vote)}
            onCast={() => castBallot(vote)}
            onArrow={() => {
              choose(OTHER[vote]);
              buttons.current[OTHER[vote]]?.focus();
            }}
            buttonRef={(el) => {
              buttons.current[vote] = el;
            }}
          />
        ))}
      </div>
      <Candidate
        name={nominee}
        avatar={avatarOf(game.chancellorId)}
        office={
          <>
            Chancellor<span className="sr-only"> nominee</span>
          </>
        }
      />
    </div>
  );
}
