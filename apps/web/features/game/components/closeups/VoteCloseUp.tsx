'use client';

import { useRef } from 'react';
import type { LobbySeat, PlayerId, PlayerView, Vote } from '@secret-hitler/core';
import { Avatar, VoteCard } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import { useCardGesture } from '../../hooks/useCardGesture';
import { useGameActions } from '../../hooks/useGameActions';
import { BALLOT_LABEL, type TurnPick } from '../../utils/primary';
import { nameOf } from '../../utils/view';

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

function Candidate({ name, avatar, office }: { name: string; avatar: number; office: string }) {
  return (
    <p className="flex min-w-0 items-center gap-2">
      <Avatar avatar={avatar} size="sm" />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm/4 font-semibold">{name}</span>
        <span className="sr-only">, </span>
        <span className="truncate text-xs/4 text-paper-muted">{office}</span>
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
      <span className={cn('block transition-[translate,scale,opacity]', LOOK[look])}>
        <VoteCard vote={vote} size="fluid" />
      </span>
    </button>
  );
}

/**
 * Your ballot: who the vote is on, then Ja! and Nein as a radiogroup. Tap (or press) one to
 * pick it, then hold the bottom bar's "Vote Ja!" or swipe the ballot up to cast it. Arrow keys
 * move and pick, Enter or Space picks. Once the server takes the vote, the ballot flies out.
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
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-3">
        <Candidate name={president} avatar={avatarOf(game.presidentId)} office="President" />
        <Candidate
          name={nominee}
          avatar={avatarOf(game.chancellorId)}
          office="Chancellor nominee"
        />
      </div>
      {/* A 5:7 ballot as tall as the tray leaves under its title, padding and the row above. */}
      <div
        role="radiogroup"
        aria-label={`Vote on ${president} and ${nominee}`}
        inert={cast !== null}
        className="flex justify-center gap-6 [--card-w:clamp(3.5rem,(var(--cover)*var(--stage-h)_-_6rem)*5/7,6rem)]"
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
    </div>
  );
}
